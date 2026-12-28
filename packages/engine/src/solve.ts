import { amt, applyFix, clamp, control, copy, isOn, settle, toggle } from './state.ts';
import type { Blocker, Control, Id, Pack, Solved, State, Suggestion } from './types.ts';

const toN = (c: Control, v: number) => (c.log ? Math.log(v / c.min) / Math.log(c.max / c.min) : (v - c.min) / (c.max - c.min));
const fromN = (c: Control, n: number) => (c.log ? c.min * (c.max / c.min) ** n : c.min + n * (c.max - c.min));

const STAY = 0.003; // pull toward where the drag began
const REST = 0.08;  // how much the other traits matter
const LATE = 4;     // how much running over time matters
const H = 0.004;
export const CLOSE = 5;

type Goal = { targets: Record<Id, number>; /** Weight for traits without a target of their own. */ others?: number; only?: ReadonlySet<Id> };

/** Damped least squares inside each control's range. Returns the base itself when nothing needs to move. */
function descend(pack: Pack, base: State, goal: Goal) {
  const vars = pack.controls.filter(c => c.solve && isOn(base, c.id) && !base.locks.includes(c.id) && (!goal.only || goal.only.has(c.id)));
  const ids = pack.traits.map(t => t.id);
  const m0 = pack.measure(base);
  const want = ids.map(k => goal.targets[k] ?? m0[k]!);
  const w = [...ids.map(k => (k in goal.targets ? 1 : goal.others ?? REST)), LATE];
  const n0 = vars.map(c => toN(c, base.amount[c.id]!));
  const make = (n: number[]) => {
    const s = copy(base);
    vars.forEach((c, i) => { s.amount[c.id] = fromN(c, n[i]!); });
    return settle(pack, s).state;
  };
  const off = (s: State) => {
    const m = pack.measure(s);
    const r = ids.map((k, q) => (want[q]! - m[k]!) / 100);
    r.push(-Math.max(0, Math.log(pack.minutes(s) / base.timeCeiling)));
    return r;
  };
  const cost = (r: number[], n: number[]) => r.reduce((t, x, q) => t + w[q]! * x * x, 0) + STAY * n.reduce((t, x, i) => t + (x - n0[i]!) ** 2, 0);
  let n = [...n0], state = settle(pack, base).state, r = off(state), L = cost(r, n), damp = 0.03;
  const N = vars.length;
  for (let it = 0; N && it < (40); it++) {
    const J = n.map((x, i) => {
      const a = [...n], h = x > 0.5 ? -H : H;
      a[i] = x + h;
      return off(make(a)).map((v, q) => (r[q]! - v) / h);
    });
    const g = J.map((row, i) => row.reduce((t, d, q) => t + w[q]! * d * r[q]!, 0) + STAY * (n0[i]! - n[i]!));
    const live = n.map((x, i) => !((x <= 1e-6 && g[i]! < 0) || (x >= 1 - 1e-6 && g[i]! > 0)));
    const A = J.map((a, i) => [...J.map((b, j) =>
      i === j ? (live[i] ? a.reduce((t, d, q) => t + w[q]! * d * d, 0) + STAY + damp : 1)
        : live[i] && live[j] ? a.reduce((t, d, q) => t + w[q]! * d * b[q]!, 0) : 0), live[i] ? g[i]! : 0]);
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) if (k !== i) {
      const f = A[k]![i]! / A[i]![i]!;
      if (f) for (let c = i; c <= N; c++) A[k]![c]! -= f * A[i]![c]!;
    }
    const next = n.map((x, i) => clamp(x + A[i]![N]! / A[i]![i]!, 0, 1));
    const s = make(next), rn = off(s), Ln = cost(rn, next);
    if (Ln < L) {
      const done = L - Ln < 1e-9;
      n = next; state = s; r = rn; L = Ln; damp = Math.max(1e-4, damp / 3);
      if (done) break;
    } else { damp *= 4; if (damp > 50) break; }
  }
  // Never hand back a recipe that newly breaks the time ceiling.
  if (pack.minutes(state) > base.timeCeiling && pack.minutes(base) <= base.timeCeiling) {
    let a = 0, b = 1;
    const at = (t: number) => make(n0.map((x, i) => x + t * (n[i]! - x)));
    for (let i = 0; i < 24; i++) { const t = (a + b) / 2; if (pack.minutes(at(t)) <= base.timeCeiling) a = t; else b = t; }
    state = a ? at(a) : base;
  }
  return state;
}

/** One position on a path: control positions from 0 to 1, and the trait's value there. */
type Stop = { n: number[]; value: number };
/** Everything a knob can do from one recipe: a continuous path each way. Plain data, so a worker can hand it over. */
export type Track = { trait: Id; from: number; ids: Id[]; down: Stop[]; up: Stop[] };

const NEAR = 0.045;    // furthest any control may move between stops, per point turned
const PUSH = 30;       // how far past 0 and 100 to aim, so the other traits' pull doesn't stop a knob early
const PRICE = 4;       // most points any other trait may move for one point of this one
const EDGE = 0.997;    // stay just inside the time ceiling
const HOLD = 100;      // how firmly a pinned trait is held, against 1 for the knob being turned
const SLIP = 1;        // most points a pinned trait may be pushed off by turning another knob
const KEEN = 8;        // the price allowed when the knob being turned is itself the main goal

/** The one trait that matters most. Everything else gives way to it, up to a point. */
export type Pin = { trait: Id; value: number };

/**
 * Walk outward from the base in small steps, each starting where the last one ended.
 * Neighboring positions are therefore neighboring recipes, which is what keeps connected knobs from jumping.
 */
export function* tracing(pack: Pack, base: State, trait: Id, step = 2, ways: number[] = [-1, 1], pin: Pin | null = null): Generator<Track, Track> {
  const vars = pack.controls.filter(c => c.solve && isOn(base, c.id) && !base.locks.includes(c.id));
  const ids = pack.traits.map(t => t.id), q0 = ids.indexOf(trait), m0 = pack.measure(base), from = m0[trait]!;
  const n0 = vars.map(c => toN(c, base.amount[c.id]!)), N = vars.length;
  const p0 = pin && pin.trait !== trait ? ids.indexOf(pin.trait) : -1, price = pin?.trait === trait ? KEEN : PRICE;
  const w = ids.map((_, q) => (q === q0 ? 1 : q === p0 ? HOLD : REST)), miss = (x: { r: number[] }) => (p0 < 0 ? 0 : Math.abs(x.r[p0]! * 100 - pin!.value));
  const works = !pack.problem(base), roomy = pack.minutes(base) <= base.timeCeiling, cap = roomy ? Math.max(base.timeCeiling * EDGE, pack.minutes(base)) : pack.minutes(base);
  const make = (n: number[]) => { const s = copy(base); vars.forEach((c, i) => { s.amount[c.id] = fromN(c, n[i]!); }); return settle(pack, s).state; };
  const at = (n: number[]) => { const s = make(n), m = pack.measure(s); return { r: ids.map(k => m[k]! / 100), late: Math.log(pack.minutes(s) / cap) }; };
  function* walk(dir: number, out: Stop[]): Generator<void> {
    let n = n0, here = at(n), was = here, still = 0;
    const slack = miss(here) + SLIP;
    const held = new Set<number>();
    const end = dir > 0 ? 100 : 0;
    for (let goal = from + dir * step; (goal - end) * dir <= PUSH && (end - out.at(-1)!.value) * dir > 0.02; goal += dir * step) {
      const want = ids.map((k, q) => (q === q0 ? goal : q === p0 ? pin!.value : m0[k]!) / 100), start = n, reach = NEAR * step;
      const cost = (x: typeof here, a: number[]) => want.reduce((t, v, q) => t + w[q]! * (v - x.r[q]!) ** 2, 0) + 60 * Math.max(0, x.late) ** 2 + STAY * a.reduce((t, v, i) => t + (v - n0[i]!) ** 2, 0);
      let L = cost(here, n), damp = 0.01;
      const lo = start.map((x, i) => (held.has(i) ? x : Math.max(0, x - reach))), hi = start.map((x, i) => (held.has(i) ? x : Math.min(1, x + reach)));
      for (let it = 0, J: { r: number[]; late: number }[] | null = null; it < 5; it++) {
        J ??= n.map((x, i) => { const a = [...n], h = x > 0.5 ? -H : H; a[i] = x + h; const y = at(a); return { r: y.r.map((v, q) => (v - here.r[q]!) / h), late: (y.late - here.late) / h }; });
        const tight = here.late > -0.004 ? 60 : 0;
        const g = J.map((d, i) => want.reduce((t, v, q) => t + w[q]! * d.r[q]! * (v - here.r[q]!), 0) - tight * d.late * here.late + STAY * (n0[i]! - n[i]!));
        // Settle which controls are pinned at an edge, then solve for the rest.
        let live = n.map((x, i) => !((x <= lo[i]! + 1e-9 && g[i]! < 0) || (x >= hi[i]! - 1e-9 && g[i]! > 0)));
        let next = n;
        for (let pass = 0; pass < 3; pass++) {
          const A = J.map((a, i) => [...J!.map((b, j) => (!live[i] || !live[j] ? (i === j ? 1 : 0)
            : a.r.reduce((t, d, q) => t + w[q]! * d * b.r[q]!, 0) + tight * a.late * b.late + (i === j ? STAY + damp : 0))), live[i] ? g[i]! : 0]);
          for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) if (k !== i) { const f = A[k]![i]! / A[i]![i]!; if (f) for (let c = i; c <= N; c++) A[k]![c]! -= f * A[i]![c]!; }
          const raw = n.map((x, i) => x + A[i]![N]! / A[i]![i]!);
          next = raw.map((x, i) => clamp(x, lo[i]!, hi[i]!));
          const more = live.map((l, i) => l && !(raw[i] !== next[i] && n[i] === next[i]));
          if (more.every((l, i) => l === live[i])) break;
          live = more;
        }
        const there = at(next), Ln = cost(there, next);
        if (Ln < L - 1e-10) { n = next; here = there; L = Ln; J = null; damp = Math.max(1e-4, damp / 4); } else { damp *= 8; if (damp > 20) break; }
      }
      const value = here.r[q0]! * 100, gain = (value - out.at(-1)!.value) * dir;
      // Past this point each step costs far more elsewhere than it gains, so the knob has done all it usefully can.
      const cost1 = Math.max(...ids.map((k, q) => (q === q0 || q === p0 || k === 'effort' ? 0 : Math.abs(here.r[q]! - was.r[q]!) * 100)));
      if (cost1 > 0.3 && cost1 > price * Math.max(gain, 0)) break;
      if (miss(here) > slack) break;
      // A knob never turns a recipe that works into one that can't be made.
      if (works && pack.problem(make(n))) {
        // Hold back the one control that tips it over, and see whether the rest can carry on.
        const safe = out.at(-1)!.n, i = n.findIndex((x, i) => !held.has(i) && Math.abs(x - safe[i]!) > 1e-6 && !pack.problem(make(n.map((y, j) => (j === i ? safe[i]! : y)))));
        if (i < 0) break;
        held.add(i); n = safe; here = at(n); goal -= dir * step;
        continue;
      }
      // Cooking in one more batch adds time all at once, so look between the stops as well as at them.
      const back = out.at(-1)!.n;
      if (roomy && [.25, .5, .75, 1].some(t => at(back.map((x, i) => x + t * (n[i]! - x))).late > 0.012)) break;
      if (gain > 0.02) { out.push({ n, value }); was = here; still = 0; } else if (++still > 5) break;
      yield;
    }
  }
  const track: Track = { trait, from, ids: vars.map(c => c.id), down: [{ n: n0, value: from }], up: [{ n: n0, value: from }] };
  // Both ways grow together, so a drag can begin before the path is finished.
  const ends = ways.map(d => walk(d, d > 0 ? track.up : track.down));
  while (ends.length) for (const e of [...ends]) { if (e.next().done) ends.splice(ends.indexOf(e), 1); else yield track; }
  return track;
}
export function trace(...args: Parameters<typeof tracing>): Track {
  const g = tracing(...args);
  for (;;) { const x = g.next(); if (x.done) return x.value; }
}

/** Slide to a value on the path. Cheap enough for every frame, and exact at the start. */
export function along(pack: Pack, base: State, track: Track, target: number): State {
  if (Math.abs(target - track.from) < 0.05) return base;
  const dir = Math.sign(target - track.from), stops = dir > 0 ? track.up : track.down;
  let i = 1;
  while (i < stops.length - 1 && (stops[i]!.value - target) * dir < 0) i++;
  const b = stops[i];
  if (!b) return base;
  const a = stops[i - 1]!, t = clamp((target - a.value) / (b.value - a.value), 0, 1), s = copy(base);
  track.ids.forEach((id, k) => { s.amount[id] = fromN(control(pack, id), a.n[k]! + t * (b.n[k]! - a.n[k]!)); });
  return settle(pack, s).state;
}

/** Turn one trait. Always measured from `base`, so dragging back to its value returns that same recipe. */
export function turn(pack: Pack, base: State, trait: Id, target: number, step = 2, pin: Pin | null = null): Solved {
  const was = pack.measure(base)[trait]!;
  if (Math.abs(target - was) < 0.05) return { state: base, wanted: target, reached: was, blockers: [] };
  return arrive(pack, base, trace(pack, base, trait, step, [Math.sign(target - was)], pin), target, pin);
}
/** Bring a pinned trait back to its value after something else changed, leaving the controls in `keep` as they were just set. */
export function hold(pack: Pack, base: State, pin: Pin, keep: Id[] = []): State {
  if (Math.abs(pack.measure(base)[pin.trait]! - pin.value) < 0.5 || pack.problem(base)) return base;
  const s = { ...base, locks: [...new Set([...base.locks, ...keep])] };
  return { ...turn(pack, s, pin.trait, pin.value, 3, pin).state, locks: base.locks };
}
export function arrive(pack: Pack, base: State, track: Track, target: number, pin: Pin | null = null): Solved {
  const state = along(pack, base, track, target), reached = pack.measure(state)[track.trait]!;
  const stops = Math.abs(target - reached) > CLOSE ? blockers(pack, state, track.trait, Math.sign(target - reached)) : [];
  // When the pin is what's in the way, say that first.
  if (stops.length && pin && pin.trait !== track.trait && (turn(pack, base, track.trait, target).reached - reached) * Math.sign(target - reached) > 3)
    stops.unshift({ kind: 'pin', id: pin.trait, text: `It could go further, but not while ${pack.traits.find(t => t.id === pin.trait)!.name.toLowerCase()} is pinned.` });
  return { state, wanted: target, reached, blockers: stops };
}

/** Bring every trait back as near as possible, moving only the named controls. */
export const restore = (pack: Pack, s: State, traits: Record<Id, number>, only: ReadonlySet<Id>) =>
  descend(pack, s, { targets: traits, only });

/** Move toward several traits at once. */
export const aim = (pack: Pack, s: State, traits: Record<Id, number>) => descend(pack, s, { targets: traits });

/** Fit a new time ceiling, changing the food as little as possible. */
export function fitTime(pack: Pack, base: State, ceiling: number): { state: State; minutes: number; fits: boolean } {
  const s = { ...copy(base), timeCeiling: ceiling };
  const state = pack.minutes(s) <= ceiling ? s : descend(pack, s, { targets: {} });
  const minutes = pack.minutes(state);
  return { state, minutes, fits: minutes <= ceiling + 1 };
}

/** What stands between here and the target: end stops, locks and time, strongest first. */
function blockers(pack: Pack, s: State, trait: Id, dir: number): Blocker[] {
  const found: { pull: number; b: Blocker }[] = [];
  const now = pack.measure(s)[trait]!, mins = pack.minutes(s), works = !pack.problem(s);
  for (const c of pack.controls) {
    if (!isOn(s, c.id) || !c.solve) continue;
    const locked = s.locks.includes(c.id), n = toN(c, amt(s, c.id));
    let best = 0, way = 0, slower = false, broken = '';
    for (const h of [-0.08, 0.08]) {
      const t = copy(s);
      t.locks = t.locks.filter(x => x !== c.id);
      t.amount[c.id] = fromN(c, clamp(n + h, 0, 1));
      // Past an end stop, look at the slope just inside it.
      if (n + h < 0 || n + h > 1) {
        t.amount[c.id] = fromN(c, clamp(n - h, 0, 1));
        const gain = -(pack.measure(settle(pack, t).state)[trait]! - now) * dir;
        if (gain > best) { best = gain; way = h; }
        continue;
      }
      const u = settle(pack, t).state, gain = (pack.measure(u)[trait]! - now) * dir;
      if (gain > best) { best = gain; way = h; slower = pack.minutes(u) > s.timeCeiling && pack.minutes(u) > mins; broken = works ? pack.problem(u)?.text ?? '' : ''; }
    }
    if (best < 0.25) continue;
    const verb = way > 0 ? 'higher' : 'lower';
    if (locked) found.push({ pull: best + 100, b: { kind: 'lock', id: c.id, text: `${c.name} is locked. Going ${verb} would help.` } });
    else if (broken) found.push({ pull: best + 50, b: { kind: 'end', id: c.id, text: `Any further and it stops working. ${broken}` } });
    else if (slower) found.push({ pull: best, b: { kind: 'time', id: c.id, text: `More ${c.name.toLowerCase()} would help, but there isn't time.` } });
    else found.push({ pull: best, b: { kind: 'end', id: c.id, text: `${c.name} can't go ${verb} without spoiling something else.` } });
  }
  found.sort((a, b) => b.pull - a.pull);
  return found.length ? found.slice(0, 3).map(f => f.b)
    : [{ kind: 'missing', text: 'Nothing in this recipe changes that. Something new has to go in.' }];
}

/** Up to three ways to get closer by switching one or two things. Never applied without being chosen. */
export function suggest(pack: Pack, base: State, trait: Id, target: number, pin: Pin | null = null): Suggestion[] {
  const here = turn(pack, base, trait, target, 5, pin).reached;
  const miss = Math.abs(target - here), mins = pack.minutes(base), work = pack.measure(base)['effort'] ?? 0;
  const tryOne = (from: State, done: Suggestion['toggles']): Suggestion[] => pack.controls.flatMap(c => {
    if (!c.toggle || !c.solve || base.locks.includes(c.id) || done.some(t => t.id === c.id)) return [];
    const on = !isOn(from, c.id);
    let s = toggle(pack, from, c.id, on).state;
    if (isOn(s, c.id) !== on) return [];
    const toggles = [...done, { id: c.id, on }];
    // A new technique may need a partner, such as yeast needing time to rise.
    for (let i = 0; i < 2; i++) {
      const p = pack.problem(s);
      if (!p) break;
      if (p.fix.pick || [...(p.fix.on ?? []), ...(p.fix.off ?? [])].some(id => base.locks.includes(id) || toggles.some(t => t.id === id))) return [];
      for (const id of p.fix.on ?? []) toggles.push({ id, on: true });
      for (const id of p.fix.off ?? []) toggles.push({ id, on: false });
      s = applyFix(pack, s, p.fix).state;
    }
    if (pack.problem(s) || toggles.length > 2 || pack.minutes(s) > base.timeCeiling) return [];
    const r = turn(pack, pin && pin.trait !== trait ? hold(pack, s, pin) : s, trait, target, 10, pin);
    if (pack.problem(r.state)) return [];
    return [{ toggles, state: r.state, reached: r.reached, gain: miss - Math.abs(target - r.reached), minutes: pack.minutes(r.state) - mins, effort: (pack.measure(r.state)['effort'] ?? 0) - work }];
  });
  const score = (x: Suggestion) => x.gain - Math.max(0, x.minutes) / 60 - Math.max(0, x.effort) / 5 - 4 * (x.toggles.length - 1);
  const rank = (a: Suggestion, b: Suggestion) => score(b) - score(a);
  const one = tryOne(base, []).sort(rank);
  const two = one.filter(x => x.toggles.length === 1).slice(0, 3).flatMap(x => tryOne(x.state, x.toggles));
  const seen = new Set<string>();
  return [...one, ...two].filter(x => x.gain > 3).sort(rank).filter(x => {
    const key = x.toggles.map(t => t.id + t.on).sort().join();
    return !seen.has(key) && !!seen.add(key);
  }).slice(0, 3);
}

