import { batch, createMemo, createSignal } from 'solid-js';
import { along, applyFix, arrive, begin, blend, change, control, copy, hold as holdTo, settle, toggle, trace, type Fix, type Id, type Note, type Pack, type Pin, type Session, type State, type Track } from '../../packages/engine/src/index.ts';
import { bread, build, chillTo, cookBy, doorway, LANDMARKS, lighter, nearest, overnight, refit, relid, repan, stockName, within, type Door, type Made, type Landmark, type Way } from '../../packs/bread/src/index.ts';
import { leap } from './motion.ts';
import * as P from './pantry.ts';
import { recover, recoverKnobs } from './recover.ts';
import type { Kept } from './saved.ts';
import type { Ask, Reply } from './worker.ts';

const KEEP = 'metarecipes-current';
type Saved = { v: 1; state: State; knobs: Id[]; cook: Session | null; pin?: Pin | null; origin?: Kept | null };
type Snap = { state: State; knobs: Id[]; pin: Pin | null };
const first = LANDMARKS.find(l => l.id === 'focaccia')!;

function restore(): Saved {
  try {
    const x = JSON.parse(localStorage.getItem(KEEP)!) as Saved, was = recover(x.state), from = x.origin && recover(x.origin.state);
    // Someone partway through cooking carries on with exactly the recipe they began.
    const cook = x.cook && recover(x.cook.recipe) && recover(x.cook.now) && Array.isArray(x.cook.actual) ? { ...x.cook, recipe: recover(x.cook.recipe)!, now: recover(x.cook.now)! } : null;
    if (was) return { v: 1, state: was, knobs: recoverKnobs(x.knobs, was), cook, pin: x.pin && Number.isFinite(x.pin.value) && bread.traits.some(t => t.id === x.pin!.trait) ? x.pin : null, origin: from ? { ...x.origin!, state: from } : null };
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
/** Said once a knob is let go at a limit with nothing past it: why it went no further. */
export type Edge = { trait: Id; at: number; why: string; pinned: Id | null };
export const [edge, setEdge] = createSignal<Edge | null>(null);
/** What the last doorway turned the recipe into, in a few words. */
export const [crossed, setCrossed] = createSignal<string | null>(null);
/** The food a turning knob has just arrived at. */
export const [arrived, setArrived] = createSignal<{ trait: Id; name: string } | null>(null);
export const [cook, setCook] = createSignal<Session | null>(saved.cook);
/** The saved recipe this one was opened from, as it was then. */
export const [origin, setFrom] = createSignal<Kept | null>(saved.origin ?? null);
export const [dragging, setDragging] = createSignal(false);

export const feel = createMemo(() => bread.measure(state()));
export const felt = createMemo(() => bread.measure(before()));
export const weights = createMemo(() => bread.grams(state()));
export const weighed = createMemo(() => bread.grams(before()));
export const minutes = createMemo(() => bread.minutes(state()));
export const problem = createMemo(() => bread.problem(state()));

const [undos, setPast] = createSignal<Snap[]>([]), [ahead, setAhead] = createSignal<Snap[]>([]);
export const canUndo = () => undos().length > 0;
export const canRedo = () => ahead().length > 0;

/* ---------- paths, traced ahead of time in the background ---------- */
const pathfinder = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
let version = 0, tracks = new Map<Id, { track: Track; done: boolean }>();
const ask = (w: Worker, q: Ask) => w.postMessage(q);
function rebase() {
  version++; tracks = new Map();
  ask(pathfinder, { kind: 'base', version, base: state(), ahead: problem() ? [] : knobs(), pin: pin() });
  const c = cook();
  if (begun()) try { localStorage.setItem(KEEP, JSON.stringify({ v: 1, state: state(), knobs: knobs(), cook: c, pin: pin(), origin: origin() } satisfies Saved)); } catch { /* private window: carry on unsaved */ }
}

/**
 * `first` is the recipe when the knob was grabbed; `base` is the one it is moving from, which a doorway replaces.
 * A position on the knob always asks for that value, and doorways sit at fixed values, so the same position means the same recipe both ways.
 */
type Step = { base: State; track: Track; door: Door; at: number; slack: number };
type Hold = { trait: Id; first: Snap; base: State; raw: number; past: Step[]; walls: Map<number, Door | null> };
/** The way back through the last doorway, good until something else changes. */
let back: { state: State; trait: Id; dir: 1 | -1 } | null = null;
let hold: Hold | null = null;
/** Points back before a doorway closes again, and the least travel between two. */
const SLACK = 2, APART = 6;
function follow() {
  const h = hold;
  if (!h) return;
  const last = h.past.at(-1), target = h.raw;
  if (last && (target - last.at) * last.door.dir < -last.slack) { outAgain(); return follow(); }
  const t = tracks.get(h.trait);
  if (!t) return;
  const next = along(bread, h.base, t.track, target), reached = bread.measure(next)[h.trait]!, far = t.done && Math.abs(target - reached) > 1.5;
  if (far) {
    const dir = Math.sign(target - reached) as 1 | -1;
    if (!h.walls.has(dir)) h.walls.set(dir, past(next, h.trait, dir));
    const door = h.walls.get(dir);
    if (door) {
      // Change over halfway across the gap, where the food beyond comes as close to the asked value as this one.
      const half = (reached + door.value) / 2, at = last ? dir * Math.max(dir * half, dir * last.at + APART) : half;
      if ((target - at) * dir >= 0) { through(door, at, t.track, Math.min(SLACK, Math.abs(at - reached) / 2)); return; }
    }
  }
  batch(() => { setState(next); setAsked(far ? target : null); });
}
/** What lies past a limit. Turning back the way it came leads to the very recipe it came from. */
function past(s: State, trait: Id, dir: 1 | -1): Door | null {
  const at = bread.measure(s)[trait]!;
  if (dir > 0 ? at > 98.5 : at < 1.5) return null;
  if (back && back.trait === trait && back.dir === -dir) { const home = bread.measure(back.state)[trait]!; if ((home - at) * dir > 1) return { trait, dir, state: back.state, value: home, food: nearest(bread, back.state)[0]!.l.id, extra: null }; }
  return doorway(bread, s, trait, dir, pin(), P.strict() ? { foods: P.kitchen()!.foods, ok: x => P.fits(x, s) } : null);
}
/** Say what the recipe has become since the knob was grabbed. */
function tell() {
  const h = hold!, d = h.past.at(-1)?.door;
  if (!d) { setCrossed(null); setArrived(null); return; }
  const now = nearest(bread, h.base)[0]!.l, was = nearest(bread, h.first.state)[0]!.l, x = d.extra && control(bread, d.extra.id).name;
  setCrossed(now !== was ? `That made it ${now.name}. Undo brings back the ${was.name}.` : x ? `${x} ${d.extra!.on ? 'went in' : 'came out'}. Undo puts it back as it was.` : null);
  setArrived({ trait: h.trait, name: now !== was || !x ? now.name : `${d.extra!.on ? 'with' : 'without'} ${x.toLowerCase()}` });
}
function through(door: Door, at: number, track: Track, slack: number) {
  const h = hold!;
  h.past.push({ base: h.base, track, door, at, slack });
  leap();
  h.base = roomy(refit(h.base, door.state)); h.walls = new Map(); back = { state: h.past.at(-1)!.base, trait: h.trait, dir: door.dir };
  batch(() => { setState(h.base); setAsked(null); tell(); });
  rebase(); ask(pathfinder, { kind: 'trace', version, trait: h.trait });
}
/** Still holding the knob and turned back past the doorway: exactly the recipe from before it. */
function outAgain() {
  const h = hold!, p = h.past.pop()!;
  leap();
  h.base = p.base; h.walls = new Map([[p.door.dir, p.door]]); back = null;
  batch(() => { setState(p.base); tell(); });
  rebase(); tracks.set(h.trait, { track: p.track, done: true });
}
pathfinder.onmessage = ({ data: r }: MessageEvent<Reply>) => {
  if (r.version !== version) return;
  tracks.set(r.track.trait, { track: r.track, done: r.done });
  if (hold?.trait === r.track.trait) follow();
};

/* ---------- changes ---------- */
const snap = (): Snap => ({ state: state(), knobs: knobs(), pin: pin() });
function remember(s: Snap) { setPast(p => [...p.slice(-99), s]); setAhead([]); }
function clear() { setMix(null); setTurned(null); setAsked(null); setNotes([]); setEdge(null); setCrossed(null); setArrived(null); }

export function grab(trait: Id) {
  if (hold) release(true);
  const base = state(), at = bread.measure(base)[trait]!;
  hold = { trait, first: snap(), base, raw: at, past: [], walls: new Map() };
  batch(() => { clear(); setBefore(base); setTurned(trait); setDragging(true); });
  if (!tracks.get(trait)?.done) ask(pathfinder, { kind: 'trace', version, trait });
}
export function pull(target: number) {
  if (!hold) return;
  // Coming back to where it started means the very same recipe, without needing a perfectly steady hand.
  const home = bread.measure(hold.first.state)[hold.trait]!;
  hold.raw = Math.abs(target - home) < .75 ? home : Math.min(100, Math.max(0, target));
  follow();
}
let hush = 0;
export function release(now = false) {
  if (!hold) return;
  const h = hold;
  // Keep following a path that is still being traced, then finish.
  if (!now && !tracks.get(h.trait)?.done) { setTimeout(() => { if (hold === h) release(); }, 16); return; }
  follow();
  hold = null;
  const wanted = asked();
  batch(() => {
    setDragging(false); if (state() !== h.first.state) remember(h.first);
    // Turning the pinned knob moves the goal, even past what this recipe can reach today.
    if (pin()?.trait === h.trait && (state() !== h.first.state || wanted !== null)) setPin({ trait: h.trait, value: wanted ?? feel()[h.trait]! });
    if (wanted !== null) {
      const at = feel()[h.trait]!, stop = arrive(bread, state(), { trait: h.trait, from: at, ids: [], down: [], up: [] }, wanted > at ? 100 : 0, pin()).blockers[0];
      if (stop?.text && Math.abs(wanted - at) > 6) setEdge({ trait: h.trait, at, why: stop.text, pinned: stop.kind === 'pin' ? stop.id! : null });
    }
  });
  clearTimeout(hush); hush = window.setTimeout(() => { if (!hold) setArrived(null); }, 1800);
  rebase();
}
/** A food's own knobs, with the one in hand kept where it is. */
function showing(s: State, keep: Id | null): Id[] {
  const own = nearest(bread, s)[0]!.l.knobs, held = [keep, pin()?.trait].filter((k): k is Id => !!k && knobs().includes(k)), rest = own.filter(k => !held.includes(k));
  return knobs().map(k => (held.includes(k) ? k : rest.shift()!)).filter(Boolean);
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
  if (b.state !== state()) { back = null; setState(kept(state(), [b0])); remember(b); rebase(); }
}
/** A direct change may need more time than allowed, so the ceiling moves with it. */
const roomy = (s: State): State => { const m = bread.minutes(s); return m > s.timeCeiling ? { ...s, timeCeiling: Math.ceil(m / 15) * 15 } : s; };

/** With a knob pinned, the rest of the recipe adjusts to bring it back. What was just changed by hand stays as set. */
const kept = (s: State, just: Id[] = []): State => { const p = pin(); return p ? holdTo(bread, s, p, just) : s; };
/** Make one knob the main goal at its current value, or let it go. Only one at a time. */
export function pinTo(trait: Id) { setPin(pin()?.trait === trait ? null : { trait, value: turned() === trait && asked() !== null ? asked()! : feel()[trait]! }); setEdge(null); setTurned(null); setAsked(null); rebase(); }

function go(next: State, found: Note[] = [], from = snap(), show = knobs(), just: Id[] = []) {
  doneAmount(); back = null;
  batch(() => { remember(from); clear(); setBefore(from.state); setState(kept(roomy(next), just)); setNotes(found); setKnobs(show); });
  rebase();
}
const useful: Partial<Record<Id, Id>> = { acid: 'tanginess', starter: 'tanginess', sugar: 'sweetness', honey: 'sweetness', laminate: 'flakiness', butter: 'richness', oil: 'richness', wholeWheat: 'earthiness', rye: 'earthiness', spelt: 'earthiness', malt: 'earthiness', seeds: 'earthiness', yeast: 'airiness', powder: 'airiness', soda: 'airiness', scald: 'moistness' };
/** Putting in something new brings its knob forward, in place of the one that says least. */
function bring(id: Id, keep?: Id): Id[] {
  const k = useful[id.replace('bread:', '')], now = knobs();
  if (!k || now.includes(k)) return now;
  const m = feel(), dull = [...now].filter(x => x !== keep && x !== pin()?.trait).reverse().reduce((a, b) => (m[b]! < m[a]! ? b : a));
  return now.map(x => (x === dull ? k : x));
}
export function flip(id: Id, on: boolean) { const r = toggle(bread, state(), id, on); go(r.state, r.notes, snap(), on ? bring(id) : knobs(), on ? [id] : []); }
export function pick(k: string, v: Id) { const s = copy(state()); s.pick[k] = v; const pan = ['surface', 'size', 'source'].includes(k), r = settle(bread, pan ? relid(state(), repan(state(), s)) : s); go(pan || k === 'form' ? lighter(r.state) : r.state, r.notes); }
/** Take up an offer about the pan or batches. */
export const take = (s: State) => go(s);
/** The same recipe with a night in the fridge, when it can take one. */
export const slept = createMemo(() => overnight(state()));
/** The same recipe started now and ready in this many minutes, with the fridge filling the gap. */
export const chilled = (mins: number) => chillTo(state(), mins);
/** Whether the fridge rest was added to a food that doesn't normally have one, so its length is only about timing. */
export const napping = () => !!state().on['bread:cold'] && !build(bread, name().l).on['bread:cold'];
export function sleep(s = slept()) {
  if (!s) return;
  go(s, [], snap(), knobs(), ['bread:cold', 'bread:rise', 'bread:proof']);
  setCrossed(`Now it rests ${Math.round(state().amount['bread:cold']!)} hours in the fridge. Undo puts it back.`);
}
/** What was swapped for what, in a sentence. */
const swapped = (m: Made) => { const say = m.swaps.map(w => `${stockName(bread, w.to ?? w.from).toLowerCase()}${w.to ? ` for ${stockName(bread, w.from).toLowerCase()}` : ' left out'}`); return say.length ? `From your pantry: ${say.join(', ').replaceAll('dutch', 'Dutch')}.` : null; };
export function takeSwaps(m: Made) { go(m.state); setCrossed(swapped(m)); }
export function lock(id: Id) { const s = copy(state()); s.locks = s.locks.includes(id) ? s.locks.filter(x => x !== id) : [...s.locks, id]; setState(s); rebase(); }
export function fix(f: Fix) { const r = applyFix(bread, state(), f); go(r.state, r.notes); }
/** Cook it another way. An oven or a burner chosen here comes along. */
export function cookIt(way: Way, heat?: Id) { const s = refit(state(), cookBy(bread, state(), way, heat)); go(s, [], snap(), nearest(bread, s)[0]!.l === name().l ? knobs() : showing(s, null)); }
export function setOrigin(r: Kept | null) { setFrom(r); rebase(); }
export function openKept(r: Kept) { setBegun(true); const was = snap(); setPin(null); setFrom(r); go(copy(r.state), [], was, r.knobs); setBefore(state()); }
/** A recipe from somewhere else, such as a past bake or a link. It is nobody's saved recipe until it's saved. */
export function openMade(s: State, say: string | null = null, show?: Id[]) { setBegun(true); const was = snap(); setPin(null); setFrom(null); go(copy(s), [], was, show ?? nearest(bread, s)[0]!.l.knobs); setBefore(state()); setCrossed(say); }
export function open(l: Landmark) { setBegun(true); const was = snap(); setPin(null); setFrom(null);
  // With the pantry in use, a food arrives made from what is there, and says what was swapped.
  const s = build(bread, l), m = P.strict() ? within(bread, s, P.stock()) : null;
  go(m?.state ?? s, [], was, l.knobs); setBefore(state()); if (m) setCrossed(swapped(m)); }
/** Back to the saved recipe it was opened from, or the food as it first came. */
export const reset = () => { const o = origin(); o ? openKept(o) : open(name().l); };
export function scaleTo(flour: number) { const s = copy(state()); s.scale = { by: 'flour', value: Math.min(5000, Math.max(50, flour)) }; go(s); }

export function undo() { const p = undos().at(-1); if (!p) return; back = null; const now = snap(); batch(() => { clear(); setPast(x => x.slice(0, -1)); setAhead(x => [...x, now]); setBefore(p.state); setState(p.state); setKnobs(p.knobs); setPin(p.pin); }); rebase(); }
export function redo() { const n = ahead().at(-1); if (!n) return; back = null; const now = snap(); batch(() => { clear(); setAhead(x => x.slice(0, -1)); setPast(x => [...x, now]); setBefore(n.state); setState(n.state); setKnobs(n.knobs); setPin(n.pin); }); rebase(); }

/** Somewhere unexpected but makeable, a short walk from one of the known foods. */
export function surprise() {
  setBegun(true);
  // From what is in the pantry, when that is in use and enough for something.
  const k = P.kitchen(), can = LANDMARKS.filter(l => !k || k.foods.has(l.id)), from = can.length ? can : LANDMARKS, l = from[Math.floor(Math.random() * from.length)]!;
  let s = (can.length && k?.foods.get(l.id)) || build(bread, l);
  const extras = ['wholeWheat', 'spelt', 'rye', 'seeds', 'herbs', 'honey', 'starter', 'malt', 'semolina', 'milk'].sort(() => Math.random() - .5).slice(0, 2);
  for (const id of extras) { const t = toggle(bread, s, `bread:${id}`, true).state; if (!bread.problem(t) && P.fits(t, s)) s = roomy(t); }
  const knob = l.knobs[Math.floor(Math.random() * l.knobs.length)]!, now = bread.measure(s)[knob]!;
  const t = along(bread, s, trace(bread, s, knob, 5), now + (now > 50 ? -1 : 1) * (15 + Math.random() * 20));
  const was = snap(); setPin(null); setFrom(null); go(bread.problem(t) ? s : t, [], was, l.knobs); setBefore(state());
}

/* ---------- blending: a slide from this recipe toward another food ---------- */
export type Mix = { from: State; name: Landmark; to: Landmark; goal: State; knobs: Id[]; t: number };
export const [mix, setMix] = createSignal<Mix | null>(null);
let slide: Snap | null = null;
export function blendWith(l: Landmark) {
  const from = state(), here = name().l;
  setBegun(true); clear();
  setMix({ from, name: here, to: l, goal: P.kitchen()?.foods.get(l.id) ?? build(bread, l), knobs: knobs(), t: 0 });
  slideTo(.5); slid();
}
export function slideTo(t: number) {
  const m = mix(); if (!m) return;
  if (!slide) { slide = snap(); setBefore(state()); setTurned(null); setAsked(null); setNotes([]); setEdge(null); setCrossed(null); back = null; }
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

/** Shorten the recipe to fit the time there is, as near as it gets. */
export function fitTime(mins: number) { grabTime(); pullTime(toTime(mins)); releaseTime(); }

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
