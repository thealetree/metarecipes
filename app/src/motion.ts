import { createEffect, createSignal, onCleanup, untrack, type Accessor } from 'solid-js';

// One animation loop for everything that moves, so connected parts always move together.
type Mover = (dt: number) => boolean;
const movers = new Set<Mover>();
let last = 0, frame = 0;
function tick(now: number) {
  const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000));
  last = now;
  for (const m of [...movers]) if (!m(dt)) movers.delete(m);
  frame = movers.size ? requestAnimationFrame(tick) : 0;
}
function wake(m: Mover) {
  movers.add(m);
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
}
let easy = 0;
/** Something big just changed: let everything take its time getting there. */
export const leap = () => { easy = performance.now() + 900; };
const still = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Follow a value without ever jumping, overshooting or shaking. `speed` is how quickly it closes in, per second.
 * While `held`, it is simply where the hand is.
 * It keeps its momentum when the target moves again mid-glide, so a long drag reads as one motion.
 */
export function glide(target: Accessor<number>, speed = 16, held: () => boolean = () => false): Accessor<number> {
  let x = untrack(target), v = 0, aim = x;
  const [at, set] = createSignal(x);
  const move: Mover = dt => {
    const w = performance.now() < easy ? Math.min(speed, 8) : speed, d = x - aim, k = (v + w * d) * dt, e = Math.exp(-w * dt);
    x = aim + (d + k) * e; v = (v - w * k) * e;
    const size = Math.max(1, Math.abs(aim));
    if (Math.abs(x - aim) < size * 2e-4 && Math.abs(v) < size * 5e-3) { x = aim; v = 0; }
    set(x);
    return x !== aim || v !== 0;
  };
  createEffect(() => {
    const next = target();
    if (held()) { x = aim = next; v = 0; movers.delete(move); set(x); return; }
    if (next === aim) return;
    aim = next;
    if (still.matches) { x = aim; v = 0; set(x); } else wake(move);
  });
  onCleanup(() => movers.delete(move));
  return at;
}

/** A value that waits for a pause before updating. For words, which would flicker if they kept pace with a drag. */
export function settled<T>(value: Accessor<T>, wait = 140): Accessor<T> {
  const [out, set] = createSignal(untrack(value));
  let t = 0;
  createEffect(() => { const v = value(); clearTimeout(t); t = window.setTimeout(() => set(() => v), wait); });
  onCleanup(() => clearTimeout(t));
  return out;
}
