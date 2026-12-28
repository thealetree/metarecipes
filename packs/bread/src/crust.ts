import { copy, type State } from '../../../packages/engine/src/index.ts';
import { a, dough, dryMinutes, form, has, lidded } from './dough.ts';
import { surface } from './heat.ts';
import { problem } from './rules.ts';
import { loaded } from './room.ts';
import { traits } from './traits.ts';

const LID = 'bread:lid';
/** Of ten published loaves baked in a pot, the lid stayed on for 40 to 83 percent of the bake. This is the middle. A lidded tin stays shut. */
const usual = (s: State) => (s.pick['surface'] === 'lidded' ? 100 : 60);
/** A pot with a lid gets its lid used: on first, then off. */
export function withLid(s: State): State {
  if (!lidded(s) || s.on[LID]) return s;
  const n = copy(s); n.on[LID] = true; n.amount[LID] = usual(n); return n;
}
/** After a new pan or oven. Someone who took the lid off keeps it off until they choose another vessel. */
export const relid = (before: State, after: State): State => (!lidded(after) ? after
  : !lidded(before) || before.pick['surface'] !== after.pick['surface'] && (before.pick['surface'] === 'lidded' || after.pick['surface'] === 'lidded') ? (() => { const n = copy(after); n.on[LID] = false; return withLid(n); })() : after);
/** Minutes with the lid on, for showing. */
export const lidMinutes = (s: State, share = a(s, 'lid')) => share / 100 * dryMinutes(s);

export type Crusty = { text: string; name: string; state: State; gain: number };
/** For a lean, crusty loaf that isn't getting its steam: a lid first, then none. Null when it wouldn't help. */
export function crusty(s: State, pot = 'dutchOven'): Crusty | null {
  if (!has(s, 'bake') || form(s) !== 'round' || a(s, 'thick') < 28 || !(has(s, 'yeast') || has(s, 'starter')) || problem(s)) return null;
  const d = dough(s); if (d.c.fat > 6 || d.c.sugar > 8 || d.src.embers) return null;
  if (lidded(s) && has(s, 'lid')) return null;
  const x = copy(s); if (!lidded(x)) x.pick['surface'] = pot;
  const state = loaded(withLid(x)), gain = traits(state)['crispness']! - traits(s)['crispness']!;
  if (!lidded(state) || problem(state) || gain < 1) return null;
  return lidded(s) ? { text: 'Steam first, then dry heat, makes a crackly crust.', name: 'Lid on, then off', state, gain }
    : { text: `Loaves like this are often baked in a ${pot === 'dutchOven' ? 'Dutch oven' : surface(pot).name.toLowerCase()}: lid on first for the rise, then off for the crust.`, name: `Use a ${pot === 'dutchOven' ? 'Dutch oven' : surface(pot).name.toLowerCase()}`, state, gain };
}
