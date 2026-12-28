import { copy, settle } from './state.ts';
import { restore } from './solve.ts';
import type { Id, Pack, State } from './types.ts';

/** A cook in progress. `recipe` stays as it was, so a slip can always be undone. */
export type Session = { recipe: State; now: State; step: number; actual: { id: Id; amount: number; atStep: number }[] };
export type Choice = {
  kind: 'match' | 'topUp' | 'adjust' | 'leave';
  state: State;
  /** Grams to add now, on top of what is already in. */
  add: Record<Id, number>;
  /** New weights for things not in yet. */
  later: Record<Id, number>;
  /** How each trait moves against the original recipe. */
  shift: Record<Id, number>;
  /** How many times bigger the batch gets. */
  bigger: number;
  /** Set when this lands outside what the model can judge. */
  beyond: Id[];
};

export const begin = (recipe: State): Session => ({ recipe: copy(recipe), now: copy(recipe), step: 0, actual: [] });
export const onStep = (x: Session, step: number): Session => ({ ...x, step });

/** Everything in the bowl or already done by the current step. */
function done(pack: Pack, s: State, step: number) {
  const plan = pack.plan(s), upTo = plan.slice(0, step + 1);
  return { plan, inside: new Set(upTo.flatMap(p => p.uses)), fixed: new Set(upTo.flatMap(p => [...p.uses, ...p.sets])), open: plan[step]?.open ?? false };
}
const outside = (pack: Pack, s: State) => pack.controls.filter(c => s.on[c.id] && c.solve && (s.amount[c.id]! > c.max * 1.0001 || s.amount[c.id]! < c.min * .9999)).map(c => c.id);

function choice(pack: Pack, x: Session, kind: Choice['kind'], state: State, had: Record<Id, number>, inside: Set<Id>, bigger = 1): Choice {
  const was = pack.measure(x.recipe), is = pack.measure(state), g = pack.grams(state);
  const add: Record<Id, number> = {}, later: Record<Id, number> = {}, planned = pack.grams(x.now);
  for (const id in g) {
    if (inside.has(id)) { if (g[id]! - had[id]! > 0.005) add[id] = g[id]! - had[id]!; }
    else if (Math.abs(g[id]! - planned[id]!) > 0.005) later[id] = g[id]!;
  }
  return { kind, state, add, later, bigger, beyond: outside(pack, state), shift: Object.fromEntries(Object.keys(was).map(k => [k, is[k]! - was[k]!])) };
}

/** Try to steer what is left of the recipe back toward the original food. Null when it wouldn't help. */
function adjust(pack: Pack, x: Session, from: State, fixed: Set<Id>, had: Record<Id, number>, inside: Set<Id>): Choice | null {
  // Ingredients not in yet are left alone: shifting one changes the weights others stand for.
  const mine = new Set(Object.keys(pack.grams(from)));
  const only = new Set(pack.controls.filter(c => !fixed.has(c.id) && !mine.has(c.id)).map(c => c.id));
  const want = pack.measure(x.recipe), miss = (s: State) => { const m = pack.measure(s); return Object.keys(want).reduce((t, k) => t + (want[k]! - m[k]!) ** 2, 0); };
  if (outside(pack, from).length) return null;
  // Whatever is done stays as it was: step back until nothing already finished would have to change.
  const goal = restore(pack, from, want, only), at = (k: number) => {
    const t = copy(from);
    for (const id of only) t.amount[id] = from.amount[id]! + (goal.amount[id]! - from.amount[id]!) * k;
    const u = settle(pack, t).state;
    return [...fixed, ...mine].every(id => Math.abs(u.amount[id]! - from.amount[id]!) < 1e-7) ? u : null;
  };
  let s = at(1);
  for (let k = .8; !s && k > .1; k -= .2) s = at(k);
  if (!s) return null;
  return miss(s) < miss(from) * .85 && miss(from) - miss(s) > 4 ? choice(pack, x, 'adjust', s, had, inside) : null;
}

/** Someone put in more or less of an ingredient than planned. */
export function slipAmount(pack: Pack, x: Session, id: Id, grams: number): Choice[] {
  const { inside, fixed, open } = done(pack, x.now, x.step), planned = pack.grams(x.now), plan = planned[id];
  if (plan === undefined || !inside.has(id) || !(grams >= 0)) return [];
  const had = { ...planned, [id]: grams }, out: Choice[] = [], by = grams / plan;
  if (Math.abs(by - 1) < 1e-6) return [];
  if (open && by > 1) out.push(choice(pack, x, 'match', pack.grow(x.now, by), had, inside, by));
  if (open && by < 1) out.push(choice(pack, x, 'topUp', copy(x.now), had, inside));
  if (grams > 0) {
    const left = pack.fromGrams(x.now, had);
    const better = adjust(pack, x, left, fixed, had, inside);
    if (better) out.push(better);
    out.push(choice(pack, x, 'leave', left, had, inside));
  }
  return out;
}

/** A wait, temperature or thickness came out differently from the plan. */
export function slipControl(pack: Pack, x: Session, id: Id, actual: number): Choice[] {
  const { inside, fixed } = done(pack, x.now, x.step), had = pack.grams(x.now);
  if (!fixed.has(id) || had[id] !== undefined) return [];
  const left = copy(x.now);
  left.amount[id] = actual;
  const out: Choice[] = [], better = adjust(pack, x, left, fixed, had, inside);
  if (better) out.push(better);
  out.push(choice(pack, x, 'leave', left, had, inside));
  return out;
}

export const accept = (x: Session, c: Choice, id: Id, amount: number): Session =>
  ({ ...x, now: c.state, actual: [...x.actual, { id, amount, atStep: x.step }] });
export const undo = (x: Session): Session => ({ ...x, now: copy(x.recipe), actual: [] });
