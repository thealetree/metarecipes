import { control, copy, settle, type State } from '../../../packages/engine/src/index.ts';
import { bread } from './index.ts';
import { a, has, yeastRate } from './dough.ts';
import { minutes } from './plan.ts';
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
export function overnight(s: State, hours = NIGHT): State | null {
  if (!(has(s, 'yeast') || has(s, 'starter')) || !(has(s, 'rise') || has(s, 'proof')) || has(s, 'cold') || problem(s)) return null;
  const n = copy(s), free = (id: string) => !s.locks.includes(`bread:${id}`), put = (id: string, v: number) => { const c = control(bread, `bread:${id}`); n.on[c.id] = true; n.amount[c.id] = Math.min(c.max, Math.max(c.min, v)); };
  put('cold', hours);
  if (free('proof')) put('proof', a(s, 'proof') + WARMUP);
  if (has(s, 'rise') && free('rise')) {
    // The fridge hours, as minutes at this kitchen's temperature. Same rates as the dough model.
    const chilled = hours * 60 * .035 / (1.1 * yeastRate(a(s, 'room') + 4)), left = a(s, 'rise') - chilled - (a(n, 'proof') - a(s, 'proof'));
    if (left < SHORT) n.on['bread:rise'] = false; else put('rise', Math.round(left / 5) * 5);
  }
  const out = settle(bread, n).state;
  return problem(out) ? null : out;
}

/** The shortest and longest fridge rest used to fill the time until a meal. */
const FEWEST = 6, MOST = 48;
/** Started now and ready in this many minutes, with the fridge taking up whatever is left over. Null when that can't be done well. */
export function chillTo(s: State, ready: number): State | null {
  if (s.locks.includes('bread:cold')) return null;
  const had = has(s, 'cold'); let n = had ? s : overnight(s);
  // The hours change how much first rise is left, which changes the hours a little. Twice is enough to settle.
  for (let i = 0; i < 2 && n; i++) {
    const hours = Math.floor((ready - minutes(n) + a(n, 'cold') * 60) / 15) / 4;
    if (hours < FEWEST || hours > MOST) return null;
    if (had) { n = copy(s); n.amount['bread:cold'] = hours; n = settle(bread, n).state; } else n = overnight(s, hours);
  }
  return n && !problem(n) && minutes(n) <= ready + 1e-6 ? n : null;
}
