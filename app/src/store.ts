import { batch, createMemo, createSignal } from 'solid-js';
import { along, applyFix, begin, blend, change, control, copy, hold as holdTo, settle, toggle, trace, type Blocker, type Fix, type Id, type Note, type Pack, type Pin, type Session, type State, type Suggestion, type Track } from '../../packages/engine/src/index.ts';
import { bread, build, LANDMARKS, nearest, repan, type Landmark } from '../../packs/bread/src/index.ts';
import type { Ask, Reply } from './worker.ts';

const KEEP = 'metarecipes-current';
type Saved = { v: 1; state: State; knobs: Id[]; cook: Session | null; pin?: Pin | null };
type Snap = { state: State; knobs: Id[]; pin: Pin | null };
const first = LANDMARKS.find(l => l.id === 'focaccia')!;

function restore(): Saved {
  try {
    const x = JSON.parse(localStorage.getItem(KEEP)!) as Saved, all = bread.controls.map(c => c.id);
    if (x.v === 1 && all.every(id => typeof x.state.on[id] === 'boolean' && Number.isFinite(x.state.amount[id])) && Object.keys(bread.picks).every(k => bread.picks[k]!.includes(x.state.pick[k]!)) && Number.isFinite(x.state.timeCeiling)
      && x.knobs.every(k => bread.traits.some(t => t.id === k))) return { ...x, pin: x.pin && Number.isFinite(x.pin.value) && bread.traits.some(t => t.id === x.pin!.trait) ? x.pin : null };
  } catch { /* nothing saved, or it can't be read */ }
  return { v: 1, state: build(bread, first), knobs: first.knobs, cook: null };
}
const had = (() => { try { return localStorage.getItem(KEEP) !== null; } catch { return false; } })();
const saved = restore();
/** Whether there is a recipe from before to go back to. */
export const [begun, setBegun] = createSignal(had);

export const [state, setState] = createSignal<State>(saved.state);
export const [knobs, setKnobs] = createSignal<Id[]>(saved.knobs);
/** The knob that matters most. Its value is a goal, so it is kept even while the recipe can't quite reach it. */
export const [pin, setPin] = createSignal<Pin | null>(saved.pin ?? null);
/** What amounts and knobs are compared with: the recipe before the last change. */
export const [before, setBefore] = createSignal<State>(saved.state);
export const [turned, setTurned] = createSignal<Id | null>(null);
/** Where the finger asked to go, when that is further than the knob can reach. */
export const [asked, setAsked] = createSignal<number | null>(null);
export const [notes, setNotes] = createSignal<Note[]>([]);
export const [stuck, setStuck] = createSignal<{ trait: Id; wanted: number; blockers: Blocker[]; suggestions: Suggestion[] } | null>(null);
export const [thinking, setThinking] = createSignal(false);
export const [cook, setCook] = createSignal<Session | null>(saved.cook);
export const [dragging, setDragging] = createSignal(false);

export const feel = createMemo(() => bread.measure(state()));
export const felt = createMemo(() => bread.measure(before()));
export const weights = createMemo(() => bread.grams(state()));
export const weighed = createMemo(() => bread.grams(before()));
export const minutes = createMemo(() => bread.minutes(state()));
export const problem = createMemo(() => bread.problem(state()));

const [past, setPast] = createSignal<Snap[]>([]), [ahead, setAhead] = createSignal<Snap[]>([]);
export const canUndo = () => past().length > 0;
export const canRedo = () => ahead().length > 0;

/* ---------- paths, traced ahead of time in the background ---------- */
const pathfinder = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const helper = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
let version = 0, tracks = new Map<Id, { track: Track; done: boolean }>();
const ask = (w: Worker, q: Ask) => w.postMessage(q);
function rebase() {
  version++; tracks = new Map();
  ask(pathfinder, { kind: 'base', version, base: state(), ahead: problem() ? [] : knobs(), pin: pin() });
  const c = cook();
  if (begun()) try { localStorage.setItem(KEEP, JSON.stringify({ v: 1, state: state(), knobs: knobs(), cook: c, pin: pin() } satisfies Saved)); } catch { /* private window: carry on unsaved */ }
}

type Hold = { trait: Id; base: State; target: number; track: Track | null };
let hold: Hold | null = null;
function follow() {
  if (!hold) return;
  const t = hold.trait === 'time' ? null : tracks.get(hold.trait);
  const track = hold.track ?? t?.track;
  if (!track) return;
  const next = along(bread, hold.base, track, hold.target), reached = bread.measure(next)[hold.trait]!;
  const far = (t?.done ?? true) && Math.abs(hold.target - reached) > 1.5;
  batch(() => { setState(next); setAsked(far ? hold!.target : null); });
}
pathfinder.onmessage = ({ data: r }: MessageEvent<Reply>) => {
  if (r.kind !== 'track' || r.version !== version) return;
  tracks.set(r.track.trait, { track: r.track, done: r.done });
  if (hold?.trait === r.track.trait) follow();
};
helper.onmessage = ({ data: r }: MessageEvent<Reply>) => {
  if (r.kind !== 'stuck' || r.version !== version) return;
  batch(() => { setThinking(false); setStuck(r); });
};

/* ---------- changes ---------- */
const snap = (): Snap => ({ state: state(), knobs: knobs(), pin: pin() });
function remember(s: Snap) { setPast(p => [...p.slice(-99), s]); setAhead([]); }
function clear() { setMix(null); setTurned(null); setAsked(null); setNotes([]); setStuck(null); setThinking(false); }

export function grab(trait: Id) {
  if (hold) release(true);
  const base = state();
  hold = { trait, base, target: bread.measure(base)[trait]!, track: null };
  batch(() => { clear(); setBefore(base); setTurned(trait); setDragging(true); });
  if (!tracks.get(trait)?.done) ask(pathfinder, { kind: 'trace', version, trait });
}
export function pull(target: number) {
  if (!hold) return;
  hold.target = Math.min(100, Math.max(0, target));
  follow();
}
export function release(now = false) {
  if (!hold) return;
  const h = hold;
  // Keep following a path that is still being traced, then finish.
  if (!now && !tracks.get(h.trait)?.done) { setTimeout(() => { if (hold === h) release(); }, 16); return; }
  follow();
  hold = null;
  const wanted = asked();
  batch(() => {
    setDragging(false); if (state() !== h.base) remember({ state: h.base, knobs: knobs(), pin: pin() });
    // Turning the pinned knob moves the goal, even past what this recipe can reach today.
    if (pin()?.trait === h.trait && (state() !== h.base || wanted !== null)) setPin({ trait: h.trait, value: wanted ?? feel()[h.trait]! });
  });
  rebase();
  if (wanted !== null && Math.abs(wanted - feel()[h.trait]!) > 5) { setThinking(true); ask(helper, { kind: 'stuck', version, base: state(), trait: h.trait, wanted, pin: pin() }); }
}

/* Dragging an amount: always worked out from where the drag began. */
let edit: { id: Id; base: Snap } | null = null;
export function setAmount(id: Id, value: number) {
  if (!edit || edit.id !== id) { doneAmount(); edit = { id, base: snap() }; batch(() => { clear(); setBefore(state()); }); }
  const r = change(bread, edit.base.state, id, value);
  batch(() => { setState(roomy(r.state)); setNotes(r.notes); });
}
export function doneAmount() {
  if (!edit) return;
  const b = edit.base, b0 = edit.id; edit = null;
  if (b.state !== state()) { setState(kept(state(), [b0])); remember(b); rebase(); }
}
/** A direct change may need more time than allowed, so the ceiling moves with it. */
const roomy = (s: State): State => { const m = bread.minutes(s); return m > s.timeCeiling ? { ...s, timeCeiling: Math.ceil(m / 15) * 15 } : s; };

/** With a knob pinned, the rest of the recipe adjusts to bring it back. What was just changed by hand stays as set. */
const kept = (s: State, just: Id[] = []): State => { const p = pin(); return p ? holdTo(bread, s, p, just) : s; };
/** Make one knob the main goal at its current value, or let it go. Only one at a time. */
export function pinTo(trait: Id) { setPin(pin()?.trait === trait ? null : { trait, value: turned() === trait && asked() !== null ? asked()! : feel()[trait]! }); setStuck(null); setTurned(null); setAsked(null); rebase(); }

function go(next: State, found: Note[] = [], from = snap(), show = knobs(), just: Id[] = []) {
  doneAmount();
  batch(() => { remember(from); clear(); setBefore(from.state); setState(kept(roomy(next), just)); setNotes(found); setKnobs(show); });
  rebase();
}
const useful: Partial<Record<Id, Id>> = { acid: 'tanginess', starter: 'tanginess', sugar: 'sweetness', honey: 'sweetness', laminate: 'flakiness', butter: 'richness', oil: 'richness', wholeWheat: 'earthiness', rye: 'earthiness', spelt: 'earthiness', malt: 'earthiness', seeds: 'earthiness', yeast: 'airiness', powder: 'airiness', soda: 'airiness', scald: 'moistness' };
/** Putting in something new brings its knob forward, in place of the one that says least. */
function bring(id: Id): Id[] {
  const k = useful[id.replace('bread:', '')], now = knobs();
  if (!k || now.includes(k)) return now;
  const m = feel(), dull = [...now].reverse().reduce((a, b) => (m[b]! < m[a]! ? b : a));
  return now.map(x => (x === dull ? k : x));
}
export function flip(id: Id, on: boolean) { const r = toggle(bread, state(), id, on); go(r.state, r.notes, snap(), on ? bring(id) : knobs(), on ? [id] : []); }
export function pick(k: string, v: Id) { const s = copy(state()); s.pick[k] = v; const r = settle(bread, k === 'surface' || k === 'size' || k === 'source' ? repan(state(), s) : s); go(r.state, r.notes); }
export function lock(id: Id) { const s = copy(state()); s.locks = s.locks.includes(id) ? s.locks.filter(x => x !== id) : [...s.locks, id]; setState(s); rebase(); }
export function fix(f: Fix) { const r = applyFix(bread, state(), f); go(r.state, r.notes); }
export function take(x: Suggestion) { const t = stuck()?.trait ?? null; go(x.state); setTurned(t); }
export function open(l: Landmark) { setBegun(true); const was = snap(); setPin(null); go(build(bread, l), [], was, l.knobs); setBefore(state()); }
/** Back to the food as it first came. */
export const reset = () => open(name().l);
export function scaleTo(flour: number) { const s = copy(state()); s.scale = { by: 'flour', value: Math.min(5000, Math.max(50, flour)) }; go(s); }

export function undo() { const p = past().at(-1); if (!p) return; const now = snap(); batch(() => { clear(); setPast(x => x.slice(0, -1)); setAhead(x => [...x, now]); setBefore(p.state); setState(p.state); setKnobs(p.knobs); setPin(p.pin); }); rebase(); }
export function redo() { const n = ahead().at(-1); if (!n) return; const now = snap(); batch(() => { clear(); setAhead(x => x.slice(0, -1)); setPast(x => [...x, now]); setBefore(n.state); setState(n.state); setKnobs(n.knobs); setPin(n.pin); }); rebase(); }

/** Somewhere unexpected but makeable, a short walk from one of the known foods. */
export function surprise() {
  setBegun(true);
  const l = LANDMARKS[Math.floor(Math.random() * LANDMARKS.length)]!;
  let s = build(bread, l);
  const extras = ['wholeWheat', 'spelt', 'rye', 'seeds', 'herbs', 'honey', 'starter', 'malt', 'semolina', 'milk'].sort(() => Math.random() - .5).slice(0, 2);
  for (const id of extras) { const t = toggle(bread, s, `bread:${id}`, true).state; if (!bread.problem(t)) s = roomy(t); }
  const knob = l.knobs[Math.floor(Math.random() * l.knobs.length)]!, now = bread.measure(s)[knob]!;
  const t = along(bread, s, trace(bread, s, knob, 5), now + (now > 50 ? -1 : 1) * (15 + Math.random() * 20));
  const was = snap(); setPin(null); go(bread.problem(t) ? s : t, [], was, l.knobs); setBefore(state());
}

/* ---------- blending: a slide from this recipe toward another food ---------- */
export type Mix = { from: State; name: Landmark; to: Landmark; goal: State; knobs: Id[]; t: number };
export const [mix, setMix] = createSignal<Mix | null>(null);
let slide: Snap | null = null;
export function blendWith(l: Landmark) {
  const from = state(), here = name().l;
  setBegun(true); clear();
  setMix({ from, name: here, to: l, goal: build(bread, l), knobs: knobs(), t: 0 });
  slideTo(.5); slid();
}
export function slideTo(t: number) {
  const m = mix(); if (!m) return;
  if (!slide) { slide = snap(); setBefore(state()); setTurned(null); setAsked(null); setNotes([]); setStuck(null); }
  batch(() => { setMix({ ...m, t }); setState(blend(bread, m.from, m.goal, t)); });
}
export function slid() {
  const m = mix(), b = slide; slide = null;
  if (!m || !b) return;
  if (pin()) setState(kept(roomy(state()))); remember(b); setKnobs(m.t > .5 ? m.to.knobs : m.knobs); rebase();
}
export const stopBlend = () => setMix(null);

/* ---------- time: a ceiling. Lowering it shortens the food; raising it only makes room. ---------- */
export const LEAST = 15, MOST = 5760;
export const toTime = (m: number) => 100 * Math.log(Math.max(LEAST, m) / LEAST) / Math.log(MOST / LEAST);
export const fromTime = (v: number) => LEAST * (MOST / LEAST) ** (v / 100);
const timed: Pack = { ...bread, traits: [...bread.traits, { id: 'time', name: 'Time available' }], measure: s => ({ ...bread.measure(s), time: toTime(bread.minutes(s)) }) };
let clock: { base: State; track: Track; from: Snap } | null = null;
export function grabTime() {
  const base = state(), free = { ...base, timeCeiling: 1e7 };
  clock = { base: free, from: snap(), track: trace(timed, free, 'time', 4, [-1], pin()) };
  batch(() => { clear(); setBefore(base); setTurned('time'); setDragging(true); });
}
export function pullTime(v: number) {
  if (!clock) return;
  const want = Math.min(100, Math.max(0, v)), need = toTime(bread.minutes(clock.base));
  const s = want >= need ? clock.base : along(timed, clock.base, clock.track, want);
  const mins = bread.minutes(s), least = toTime(mins);
  batch(() => { setState({ ...s, timeCeiling: Math.max(fromTime(want), mins) }); setAsked(want < least - 1.5 ? want : null); });
}
export function releaseTime() {
  if (!clock) return;
  const f = clock.from; clock = null;
  batch(() => { setDragging(false); const s = state(); setState({ ...s, timeCeiling: Math.max(bread.minutes(s), s.timeCeiling) }); remember(f); });
  rebase();
}

/* ---------- the name line ---------- */
const WORDS: Record<Id, [string, string]> = { stretchiness: ['stretchier', 'less stretchy'], chewiness: ['chewier', 'softer'], airiness: ['airier', 'denser'], tenderness: ['more tender', 'firmer'], moistness: ['moister', 'drier'], flakiness: ['flakier', 'less flaky'],
  silkiness: ['silkier', 'rougher'], thickness: ['thicker', 'thinner'], crispness: ['crisper', 'less crisp'], browning: ['darker', 'paler'], tanginess: ['tangier', 'milder'], sweetness: ['sweeter', 'less sweet'], richness: ['richer', 'leaner'], earthiness: ['earthier', 'plainer'], smokiness: ['smokier', 'less smoky'] };
export const name = createMemo<{ l: Landmark; about: string }>(old => {
  const near = nearest(bread, state()), m2 = mix();
  if (m2 && m2.name !== m2.to) {
    const [a, b] = m2.t < .5 ? [m2.name, m2.to] : [m2.to, m2.name], share = Math.min(m2.t, 1 - m2.t);
    return { l: a, about: share < .03 ? a.about : share > .42 ? `halfway to ${b.name}` : share > .2 ? `drifting toward ${b.name}` : `with a hint of ${b.name}` };
  }
  // Hold on to the current name until another is clearly closer, so it never flickers between two.
  const was = old && near.find(x => x.l === old.l), here = was && was.distance < near[0]!.distance + 1 ? was : near[0]!;
  const m = feel(), off = Object.keys(WORDS).map(k => ({ k, d: m[k]! - here.typical[k]! })).filter(x => Math.abs(x.d) > 5).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2);
  const next = near.find(x => x.l !== here.l)!, drift = here.distance > 4 && next.distance < here.distance * 1.9 ? next.l.name : '';
  if (drift) return { l: here.l, about: `${off[0] ? `${WORDS[off[0].k]![off[0].d > 0 ? 0 : 1]}, ` : ''}drifting toward ${drift}` };
  return { l: here.l, about: off.length ? `${off.map(x => WORDS[x.k]![x.d > 0 ? 0 : 1]).join(' and ')}` : here.l.about };
});

export function startCooking() { setCook(begin(state())); rebase(); }
export function keepCooking(x: Session | null) { setCook(x); rebase(); }
export const controlOf = (id: Id) => control(bread, id);
rebase();
