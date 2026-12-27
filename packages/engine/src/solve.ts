import { amt, applyFix, clamp, copy, isOn, settle, toggle } from './state.ts';
import type { Blocker, Control, Id, Pack, Solved, State, Suggestion } from './types.ts';

const toN = (c: Control, v: number) => (c.log ? Math.log(v / c.min) / Math.log(c.max / c.min) : (v - c.min) / (c.max - c.min));
const fromN = (c: Control, n: number) => (c.log ? c.min * (c.max / c.min) ** n : c.min + n * (c.max - c.min));

const STAY = 0.003; // pull toward where the drag began
const REST = 0.08;  // how much the other traits matter
const LATE = 4;     // how much running over time matters
const H = 0.004;
export const CLOSE = 5;

type Goal = { targets: Record<Id, number>; /** Weight for traits without a target of their own. */ others?: number; only?: ReadonlySet<Id>; rounds?: number };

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
  for (let it = 0; N && it < (goal.rounds ?? 40); it++) {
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

/** Turn one trait. Always starts from `base`, so dragging back to its value returns that same recipe. */
export function turn(pack: Pack, base: State, trait: Id, target: number, rounds = 40): Solved {
  const was = pack.measure(base)[trait]!;
  if (Math.abs(target - was) < 0.05) return { state: base, wanted: target, reached: was, blockers: [] };
  let state = descend(pack, base, { targets: { [trait]: target }, rounds });
  let reached = pack.measure(state)[trait]!;
  if (Math.abs(target - reached) > Math.abs(target - was)) { state = base; reached = was; }
  return { state, wanted: target, reached, blockers: Math.abs(target - reached) > CLOSE ? blockers(pack, state, trait, Math.sign(target - reached)) : [] };
}

/** Bring every trait back as near as possible, moving only the named controls. */
export const restore = (pack: Pack, s: State, traits: Record<Id, number>, only: ReadonlySet<Id>) =>
  descend(pack, s, { targets: traits, only });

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
  const now = pack.measure(s)[trait]!, mins = pack.minutes(s);
  for (const c of pack.controls) {
    if (!isOn(s, c.id) || !c.solve) continue;
    const locked = s.locks.includes(c.id), n = toN(c, amt(s, c.id));
    let best = 0, way = 0, slower = false;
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
      if (gain > best) { best = gain; way = h; slower = pack.minutes(u) > s.timeCeiling && pack.minutes(u) > mins; }
    }
    if (best < 0.25) continue;
    const verb = way > 0 ? 'higher' : 'lower';
    if (locked) found.push({ pull: best + 100, b: { kind: 'lock', id: c.id, text: `${c.name} is locked. Going ${verb} would help.` } });
    else if (slower) found.push({ pull: best, b: { kind: 'time', id: c.id, text: `More ${c.name.toLowerCase()} would help, but there isn't time.` } });
    else found.push({ pull: best, b: { kind: 'end', id: c.id, text: `${c.name} can't go ${verb} without spoiling something else.` } });
  }
  found.sort((a, b) => b.pull - a.pull);
  return found.length ? found.slice(0, 3).map(f => f.b)
    : [{ kind: 'missing', text: 'Nothing in this recipe changes that. Something new has to go in.' }];
}

/** Up to three ways to get closer by switching one or two things. Never applied without being chosen. */
export function suggest(pack: Pack, base: State, trait: Id, target: number): Suggestion[] {
  const here = turn(pack, base, trait, target).reached;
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
    const r = turn(pack, s, trait, target, 12);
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

