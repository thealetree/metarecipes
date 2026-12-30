import { control, copy, settle, type State } from '../../../packages/engine/src/index.ts';
import { bread } from './index.ts';
import { a, has, yeastRate } from './dough.ts';
import { problem } from './rules.ts';

/** Hours in the fridge, and how much longer the second rise takes because the dough comes out cold. Judgment, not measured. */
export const NIGHT = 12, WARMUP = 60;
/** Below this a first rise isn't worth a step of its own. */
const SHORT = 20;

/**
 * The same dough, rested in the fridge overnight. What it now rises in the fridge and after comes off the first rise,
 * so it isn't overdone by morning. A slow dough keeps part of its first rise; a quick one goes straight in.
 * Null when it has nothing to rise, is chilled already, or doesn't work yet.
 */
export function overnight(s: State): State | null {
  if (!(has(s, 'yeast') || has(s, 'starter')) || !(has(s, 'rise') || has(s, 'proof')) || has(s, 'cold') || problem(s)) return null;
  const n = copy(s), free = (id: string) => !s.locks.includes(`bread:${id}`), put = (id: string, v: number) => { const c = control(bread, `bread:${id}`); n.on[c.id] = true; n.amount[c.id] = Math.min(c.max, Math.max(c.min, v)); };
  put('cold', NIGHT);
  if (free('proof')) put('proof', a(s, 'proof') + WARMUP);
  if (has(s, 'rise') && free('rise')) {
    // The fridge hours, as minutes at this kitchen's temperature. Same rates as the dough model.
    const chilled = NIGHT * 60 * .035 / (1.1 * yeastRate(a(s, 'room') + 4)), left = a(s, 'rise') - chilled - (a(n, 'proof') - a(s, 'proof'));
    if (left < SHORT) n.on['bread:rise'] = false; else put('rise', Math.round(left / 5) * 5);
  }
  const out = settle(bread, n).state;
  return problem(out) ? null : out;
}
