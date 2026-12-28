import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js';
import * as S from './store.ts';

/** `end` is a clock time, so a timer stays right however long the page slept. `left` is set while it's paused. */
export type Timer = { id: string; name: string; end: number; left: number | null; rung: boolean };
const KEY = 'metarecipes-timers';
const read = (): Timer[] => { try { return (JSON.parse(localStorage.getItem(KEY)!) as Timer[]).filter(t => typeof t.id === 'string' && typeof t.name === 'string' && Number.isFinite(t.end) && Date.now() - t.end < 36e5 * 12).map(t => ({ ...t, left: Number.isFinite(t.left) ? t.left : null, rung: t.rung === true })); } catch { return []; } };
export const [timers, set] = createSignal<Timer[]>(read());
const [now, setNow] = createSignal(Date.now());
const keep = (x: Timer[]) => { set(x); try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* private window */ } };

/* Sound is only allowed after a tap, and starting a timer is one. */
let ears: AudioContext | null = null;
const listen = () => { try { ears ??= new AudioContext(); void ears.resume(); } catch { /* no sound here */ } };
function ring() {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  if (!ears) return;
  for (let i = 0; i < 6; i++) { const at = ears.currentTime + Math.floor(i / 2) * .9 + i % 2 * .22, o = ears.createOscillator(), g = ears.createGain(); o.frequency.value = i % 2 ? 880 : 660; g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.35, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .5); o.connect(g).connect(ears.destination); o.start(at); o.stop(at + .55); }
}
export function startTimer(name: string, minutes: number) { listen(); setNow(Date.now()); keep([...timers(), { id: crypto.randomUUID(), name, end: Date.now() + minutes * 6e4, left: null, rung: false }]); }
const patch = (id: string, f: (t: Timer) => Timer) => keep(timers().map(t => (t.id === id ? f(t) : t)));
const left = (t: Timer) => t.left ?? t.end - now();
const face = (ms: number) => { const s = Math.ceil(Math.max(0, ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };

/** Every running timer, along the bottom of whatever page is open. */
export function Timers() {
  const tick = () => { setNow(Date.now()); const due = timers().filter(t => t.left === null && !t.rung && t.end <= Date.now()); if (due.length) { keep(timers().map(t => (due.includes(t) ? { ...t, rung: true } : t))); ring(); } };
  createEffect(() => { if (timers().length) { const i = setInterval(tick, 250); onCleanup(() => clearInterval(i)); } });
  const back = () => { if (!document.hidden) { tick(); void awake(); } };
  document.addEventListener('visibilitychange', back); onCleanup(() => document.removeEventListener('visibilitychange', back));
  createEffect(() => { S.cook(); timers().length; void awake(); });
  createEffect(() => document.documentElement.classList.toggle('timing', timers().length > 0));
  return <Show when={timers().length}><div class="timers" role="region" aria-label="Timers"><For each={timers()}>{t => { const done = () => t.rung; return <div class="timer" classList={{ done: done() }}>
    <span class="for">{t.name}</span><b role="timer">{done() ? 'Time’s up' : face(left(t))}</b>
    <Show when={!done()}><button class="link" aria-label={`${t.left === null ? 'Pause' : 'Resume'} the ${t.name} timer`} onClick={() => { listen(); patch(t.id, x => (x.left === null ? { ...x, left: Math.max(0, x.end - Date.now()) } : { ...x, end: Date.now() + x.left, left: null })); }}>{t.left === null ? 'Pause' : 'Resume'}</button></Show>
    <button class="link" aria-label={`+1 min for ${t.name}`} onClick={() => { listen(); patch(t.id, x => ({ ...x, rung: false, ...(x.left !== null ? { left: x.left + 6e4 } : { end: Math.max(Date.now(), x.end) + 6e4 }) })); }}>+1 min</button>
    <button class="link" aria-label={`${done() ? 'OK, clear' : 'Stop'} the ${t.name} timer`} onClick={() => keep(timers().filter(x => x.id !== t.id))}>{done() ? 'OK' : 'Stop'}</button></div>; }}</For>
    <p class="hidden" role="alert">{timers().filter(t => t.rung).map(t => `Time’s up: ${t.name}.`).join(' ')}</p></div></Show>;
}

/* ---------- the screen ---------- */
type Sentinel = { released: boolean; release(): Promise<void> };
let hold: Sentinel | null = null, asking = false;
export const [lit, setLit] = createSignal(false);
/** Keep the screen on while someone is cooking or waiting for a timer. The browser may say no, on low battery for one. */
async function awake() {
  const lock = (navigator as { wakeLock?: { request(k: 'screen'): Promise<Sentinel & EventTarget> } }).wakeLock, want = () => S.cook() !== null || timers().some(t => !t.rung);
  if (!lock || asking) return;
  if (!want()) { const h = hold; hold = null; setLit(false); await h?.release().catch(() => {}); return; }
  if (document.hidden || hold && !hold.released) return;
  asking = true;
  try { const h = await lock.request('screen'); hold = h; setLit(true); h.addEventListener('release', () => { if (hold === h || !hold) { hold = null; setLit(false); } }); } catch { setLit(false); }
  asking = false;
  if (!want()) void awake();
}
