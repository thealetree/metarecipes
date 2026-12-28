import { createEffect, createMemo, createSignal, For, on, onCleanup, Show } from 'solid-js';
import { write } from '../../packs/bread/src/index.ts';
import * as S from './store.ts';
import { say, time } from './words.ts';

/**
 * `end` is a clock time, so a timer stays right however long the page slept. `left` is set while it's paused.
 * `of` is the part of the recipe it times and `mins` what the recipe last said for it, so it can follow a change. `moved` is how far the last change took it.
 */
export type Timer = { id: string; name: string; end: number; left: number | null; rung: boolean; of?: string | undefined; mins?: number | undefined; moved?: number | undefined };
type Step = ReturnType<typeof write>[number];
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
export function startTimer(name: string, minutes: number, of: string) { listen(); setNow(Date.now()); keep([...timers(), { id: crypto.randomUUID(), name, end: Date.now() + minutes * 6e4, left: null, rung: false, of, mins: minutes }]); }
const patch = (id: string, f: (t: Timer) => Timer) => keep(timers().map(t => (t.id === id ? f(t) : t)));
const left = (t: Timer) => t.left ?? t.end - now();
const face = (ms: number) => { const s = Math.ceil(Math.max(0, ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };


/* ---------- following the recipe ---------- */
/** Worth timing: anything with a real wait or time on the heat. When cooking goes by look, it rings early, as a nudge to check. */
export const timed = (s: Step) => { const m = s.id === 'heat' ? 0 : s.id === 'cook' ? s.minutes * .9 : s.minutes; return (s.wait || ['cook', 'covered', 'boil', 'steam', 'knead', 'whip'].includes(s.id)) && m >= .25 ? (m < 1 ? m : Math.round(m)) : null; };
/** How long until the heat should go on, counted from the start of this step. */
export const heatIn = (s: Step) => ((s.heatIn ?? 0) >= 2 ? Math.round(s.heatIn!) : null);
export const HEAT = 'heat:';
/** When the recipe changes, a timer moves by as much as its step did. Time already passed, and any added or taken off by hand, still counts. */
function follow() {
  const c = S.cook(), old = timers();
  // Once cooking is over the timers are on their own, so they never follow some other recipe.
  if (!c) { if (old.some(t => t.of)) keep(old.map(t => ({ ...t, of: undefined }))); return; }
  if (!old.some(t => t.of)) return;
  const due = new Map<string, number | null>(write(c.now, say()).flatMap(s => [[s.id, timed(s)], [HEAT + s.id, heatIn(s)]] as const));
  const next = old.map(t => { const m = t.of ? due.get(t.of) : null; if (m == null || t.mins === undefined || m === t.mins) return t; const by = m - t.mins, x = shift(t, by * 6e4); return { ...x, mins: m, moved: by }; });
  if (next.some((t, i) => t !== old[i])) keep(next);
}
/** Move a timer's end. One that has rung starts counting again only if that leaves time to wait. */
const shift = (t: Timer, ms: number): Timer => (t.left !== null ? { ...t, left: Math.max(0, t.left + ms) } : { ...t, end: t.end + ms, rung: t.rung && t.end + ms <= Date.now() });
/** Long waits move in bigger steps, so an overnight rise doesn't need a hundred taps. */
const nudge = (ms: number) => (ms > 72e5 ? 15 : ms > 12e5 ? 5 : 1);
const byHand = (id: string, min: number) => { listen(); setNow(Date.now()); patch(id, t => ({ ...shift(t.rung ? { ...t, end: Date.now() } : t, min * 6e4), moved: undefined })); };

/** Every running timer, along the bottom of whatever page is open. */
export function Timers() {
  const tick = () => { setNow(Date.now()); const due = timers().filter(t => t.left === null && !t.rung && t.end <= Date.now()); if (due.length) { keep(timers().map(t => (due.includes(t) ? { ...t, rung: true } : t))); ring(); } };
  createEffect(() => { if (timers().length) { const i = setInterval(tick, 250); onCleanup(() => clearInterval(i)); } });
  const back = () => { if (!document.hidden) { tick(); void awake(); } };
  document.addEventListener('visibilitychange', back); onCleanup(() => document.removeEventListener('visibilitychange', back));
  createEffect(() => { S.cook(); timers().length; void awake(); });
  createEffect(() => document.documentElement.classList.toggle('timing', timers().length > 0));
  createEffect(on(S.cook, follow));
  // Listed by id, so a button keeps its focus while its timer changes.
  const ids = createMemo(() => timers().map(t => t.id), [], { equals: (a, b) => a.join() === b.join() });
  return <Show when={timers().length}><div class="timers" role="region" aria-label="Timers"><For each={ids()}>{id => { const t = createMemo<Timer>(was => timers().find(x => x.id === id) ?? was!), done = () => t().rung, by = () => nudge(left(t()));
    return <div class="timer" classList={{ done: done() }}>
      <span class="for"><span>{t().name}</span><small role="status">{t().moved ? `${time(Math.abs(t().moved!))} ${t().moved! > 0 ? 'longer' : 'shorter'} now` : ''}</small></span>
      <div class="count"><button class="link" disabled={done() || left(t()) <= 6e4} aria-label={`−${by()} min for ${t().name}`} onClick={() => byHand(id, -by())}>−{by()} min</button>
        <b role="timer">{done() ? 'Time’s up' : face(left(t()))}</b>
        <button class="link" aria-label={`+${by()} min for ${t().name}`} onClick={() => byHand(id, by())}>+{by()} min</button></div>
      <div class="acts"><Show when={!done()}><button class="link" aria-label={`${t().left === null ? 'Pause' : 'Resume'} the ${t().name} timer`} onClick={() => { listen(); patch(id, x => (x.left === null ? { ...x, left: Math.max(0, x.end - Date.now()) } : { ...x, end: Date.now() + x.left, left: null })); }}>{t().left === null ? 'Pause' : 'Resume'}</button></Show>
        <button class="link" aria-label={`${done() ? 'OK, clear' : 'Stop'} the ${t().name} timer`} onClick={() => keep(timers().filter(x => x.id !== id))}>{done() ? 'OK' : 'Stop'}</button></div></div>; }}</For>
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
