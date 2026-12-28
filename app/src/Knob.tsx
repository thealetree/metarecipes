import { createSignal, createUniqueId, Show } from 'solid-js';
import { glide } from './motion.ts';

const point = (v: number, r: number) => { const a = (135 + 2.7 * v) * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`; };
type Props = { name: string; value: number; was: number; on: boolean; asked: number | null; show?: (v: number) => string; read?: (typed: string) => number; grab(): void; pull(v: number): void; release(): void };

/** A flat dial. Drag sideways, use the arrow keys, or tap it to type a number. */
export function Knob(p: Props) {
  // The knob in hand keeps up with the finger. The ones it carries along glide a little more softly.
  const quick = glide(() => p.value, 42), soft = glide(() => p.value, 15), at = () => (p.on ? quick() : soft());
  const [typing, setTyping] = createSignal(false);
  const words = (v: number) => (p.show ? p.show(v) : String(Math.round(v)));
  let start: { x: number; v: number; id: number; moved: boolean } | null = null, keys = 0, goal = 0, box!: HTMLDivElement;
  const clip = createUniqueId();
  const moved = () => Math.abs(at() - p.was) > .6;
  const arc = () => { const lo = Math.min(at(), p.was), hi = Math.max(at(), p.was); return `M${point(lo, 46)}A46 46 0 ${hi - lo > 66.6 ? 1 : 0} 1 ${point(hi, 46)}`; };
  const endKeys = () => { clearTimeout(keys); if (keys) { keys = 0; p.release(); } };
  const nudge = (d: number) => { if (!keys) { goal = p.value; p.grab(); } goal = Math.min(100, Math.max(0, goal + d)); p.pull(goal); clearTimeout(keys); keys = window.setTimeout(endKeys, 700); };
  const typed = (s: string) => { setTyping(false); box.focus(); const v = p.read ? p.read(s) : parseFloat(s); if (Number.isFinite(v)) { p.grab(); p.pull(v); p.release(); } };
  return <div class="knob">
    <div ref={box} class="dial" classList={{ on: p.on }} role="slider" tabindex="0" aria-label={p.name} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(p.value)}
      aria-valuetext={`${words(p.value)}${p.asked !== null ? `, you asked for ${words(p.asked)}` : ''}`}
      onPointerDown={e => { if (e.button) return; endKeys(); start = { x: e.clientX, v: p.value, id: e.pointerId, moved: false }; box.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (!start || e.pointerId !== start.id) return; const d = e.clientX - start.x; if (!start.moved) { if (Math.abs(d) < 4) return; start.moved = true; start.x += Math.sign(d) * 4; p.grab(); } p.pull(start.v + (e.clientX - start.x) * .45); }}
      onPointerUp={() => { const s = start; start = null; if (s?.moved) p.release(); else if (s) setTyping(true); }}
      onPointerCancel={() => { const s = start; start = null; if (s?.moved) p.release(); }}
      onKeyDown={e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); nudge(d); } else if (e.key === 'Enter') { e.preventDefault(); endKeys(); setTyping(true); } }}
      onBlur={endKeys}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <clipPath id={clip}><circle cx="50" cy="50" r="40" /></clipPath><circle class="disc" cx="50" cy="50" r="40" />
        {/* Fills from the bottom and deepens, so a full knob reads as full from across the page. */}
        <rect class="fill" clip-path={`url(#${clip})`} x="10" width="80" y={90 - .8 * at()} height={.8 * at()} style={{ '--v': `${at()}%` }} />
        <Show when={at() > 98.5}><circle class="full" cx="50" cy="50" r="34" /></Show>
        <Show when={moved()}><path class="trail" d={arc()} /></Show>
        <Show when={p.asked !== null}><circle class="goal" cx={point(p.asked!, 46).split(' ')[0]} cy={point(p.asked!, 46).split(' ')[1]} r="3.6" /></Show>
        <path class="notch" d="M79 50H85" transform={`rotate(${135 + 2.7 * at()} 50 50)`} />
        <text x="50" y={p.show ? 57 : 59.5} classList={{ small: !!p.show }}>{words(at())}</text>
      </svg>
    </div>
    <Show when={typing()}><input class="type" aria-label={`${p.name}, type a value`} inputmode={p.read ? 'text' : 'numeric'} value={words(p.value)} ref={el => queueMicrotask(() => { el.focus(); el.select(); })}
      onKeyDown={e => { if (e.key === 'Enter') typed(e.currentTarget.value); if (e.key === 'Escape') { setTyping(false); box.focus(); } }} onBlur={() => setTyping(false)} /></Show>
    <span aria-hidden="true">{p.name}</span>
  </div>;
}
