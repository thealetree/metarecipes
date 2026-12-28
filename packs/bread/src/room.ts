import { copy, type State } from '../../../packages/engine/src/index.ts';
import { a, composition, dough, dryMinutes, form, has, isBatter, parts } from './dough.ts';
import { flourGrams, vesselWidth } from './plan.ts';
import { sizeOf, SIZES, source, surface, SURFACES } from './heat.ts';
import { problem } from './rules.ts';

/**
 * How the dough goes in the oven: all in one pan, in two pans side by side or on two shelves, or in batches.
 * This is a choice kept with the recipe. Turning a knob never changes it, so baking time never jumps mid-turn.
 */
export const LOADS = { one: { name: 'All at once', holds: 1, turns: 1 }, pair: { name: 'Two pans at once', holds: 2, turns: 1 }, 2: { name: '2 batches', holds: 2, turns: 2 }, 3: { name: '3 batches', holds: 3, turns: 3 }, 4: { name: '4 batches', holds: 4, turns: 4 }, 5: { name: '5 batches', holds: 5, turns: 5 }, 6: { name: '6 batches', holds: 6, turns: 6 } } as const;
export type LoadId = keyof typeof LOADS | string;
/** A little squeezing is fine. Past this it no longer fits. */
const SQUEEZE = 1.1;

/** How many panfuls there are, as a smooth number. */
export function panfuls(s: State): number {
  const weight = composition(parts(s)).total * flourGrams(s) / 100;
  if (has(s, 'fry')) return weight / 300;
  const w = vesselWidth(s), shape = form(s);
  // A 9-inch loaf tin takes about a kilogram.
  if (shape === 'loaf') return weight / (1000 * surface(s.pick['surface']).width / 9 * sizeOf(s.pick['size']) ** 2);
  const room = shape === 'slab' ? w * w * .9 : Math.PI / 4 * w * w * .85 * (shape === 'case' ? 1.9 : 1);
  return weight / 1.1 * (1 + 1.2 * dough(s).air) / (a(s, 'thick') / 10) / room;
}
/** Two light pans fit a full-size oven together. Stones, lidded pots and small ovens take one. */
export function canPair(s: State): boolean {
  const src = source(s.pick['source']), top = surface(s.pick['surface']);
  return has(s, 'bake') && src.enclosed && src.width >= 16 && top.warm === 0 && top.sides;
}
export function loading(s: State): { holds: number; turns: number; pair: boolean } {
  const l = LOADS[s.pick['loads'] as keyof typeof LOADS] ?? LOADS.one, pair = s.pick['loads'] === 'pair' && canPair(s);
  return { holds: l.holds, turns: s.pick['loads'] === 'pair' && !pair ? 2 : l.turns, pair };
}
/** How many times over the cooking time runs. Pancakes and frying go round by round, so theirs grows evenly. */
export const rounds = (s: State): number => (!dryMinutes(s) ? 1 : has(s, 'bake') ? loading(s).turns : Math.max(1, panfuls(s)));

/** The simplest way to load the oven that holds it all. */
export function loadFor(s: State): string {
  const n = panfuls(s);
  return n <= SQUEEZE ? 'one' : n <= 2 * SQUEEZE && canPair(s) ? 'pair' : String(Math.min(6, Math.max(2, Math.ceil(n / SQUEEZE))));
}
export function loaded(s: State): State {
  if (!has(s, 'bake')) return s;
  const to = loadFor(s); if (s.pick['loads'] === to) return s;
  const n = copy(s); n.pick['loads'] = to; return n;
}
/** After a new pan or oven: fewer loads if fewer will do. More is offered, not assumed. */
export function lighter(s: State): State {
  const to = loadFor(s), now = loading(s), next = LOADS[to as keyof typeof LOADS];
  return next.holds < now.holds || next.holds === now.holds && next.turns < now.turns ? loaded(s) : s;
}

/** Keep the way it was loaded while the pan and shape are the same. Another pan or shape starts afresh. */
export function refit(before: State, after: State): State {
  if (['form', 'surface', 'source', 'size'].some(k => before.pick[k] !== after.pick[k]) || has(before, 'bake') !== has(after, 'bake')) return loaded(after);
  if (before.pick['loads'] === after.pick['loads']) return after;
  const n = copy(after); n.pick['loads'] = before.pick['loads'] ?? 'one'; return n;
}

/** One way to make the dough and the pan suit each other. */
export type Offer = { id: string; name: string; state: State; less?: number };
export type Room = { kind: 'over' | 'spare' | 'loose'; text: string; offers: Offer[] };
const thing = (s: State) => (form(s) === 'loaf' || s.pick['surface'] === 'tartTin' ? 'tin' : 'pan');

/** Whether the pan suits the dough, and what would suit it better. Null when there is nothing worth saying. */
export function room(s: State): Room | null {
  if (!has(s, 'bake') || problem(s)) return null;
  const n = panfuls(s), { holds, turns, pair } = loading(s), top = surface(s.pick['surface']), name = top.name.toLowerCase(), slab = form(s) === 'slab';
  const using = (pick: Record<string, string>): State => { const x = copy(s); Object.assign(x.pick, pick); return x; };
  const fits = (x: State, by = holds) => panfuls(x) <= by * SQUEEZE && !problem(x);
  const sizes = Object.keys(SIZES), at = sizes.indexOf(s.pick['size'] ?? 'regular');
  /** The same dough at the same thickness, in another vessel that takes it in this many loads. */
  const vessel = (by: number, loads: string): Offer | null => {
    for (const size of sizes.slice(at + 1)) { const x = using({ size, loads }); if (fits(x, by)) return { id: 'pan', name: `Use a ${SIZES[size as keyof typeof SIZES].name.toLowerCase()} ${name}`, state: x }; }
    // Otherwise the most similar vessel with room: same kind of sides, lid and heat, and deep enough.
    const found = Object.entries(SURFACES).filter(([id, v]) => id !== s.pick['surface'] && v.sides === top.sides && v.covered === top.covered && v.steam < .5 === top.steam < .5 && !(v.deep && !top.deep) && !['muffinTin', 'tartTin'].includes(id) && (!(slab || isBatter(s)) || a(s, 'thick') * .85 <= v.wall))
      .map(([id, v]) => ({ v, x: using({ surface: id, size: 'regular', loads }), far: Math.abs(v.store - top.store) + Math.abs(v.conduct - top.conduct) })).filter(o => fits(o.x, by)).sort((p, q) => p.far - q.far)[0];
    return found ? { id: 'pan', name: `Use a ${found.v.name.toLowerCase()}`, state: found.x } : null;
  };
  if (n > holds * SQUEEZE) {
    const offers: Offer[] = [], keep = s.pick['loads'] ?? 'one', big = vessel(holds, keep);
    if (big) offers.push(big);
    if (holds < 2 && canPair(s) && n <= 2 * SQUEEZE) offers.push({ id: 'pair', name: `Two ${thing(s)}s at once`, state: using({ loads: 'pair' }) });
    const many = Math.max(2, Math.ceil(n / SQUEEZE)); if (many <= 6) offers.push({ id: 'batches', name: `${many} batches`, state: using({ loads: String(many) }) });
    const less = holds / n, small = copy(s); small.scale = { by: 'flour', value: flourGrams(s) * less };
    if (!offers.length || less > .3 && small.scale.value >= 50) offers.push({ id: 'less', name: `Make ${Math.max(5, Math.round((1 - less) * 20) * 5)}% less`, state: small, less });
    return { kind: 'over', text: pair ? `That’s more than two ${thing(s)}s hold.` : holds > 1 ? `That won’t fit in ${turns} batches.` : `That’s more than one ${name} holds.`, offers };
  }
  if (holds > 1) {
    const to = loadFor(s), next = LOADS[to as keyof typeof LOADS];
    // A wider margin on the way back, so it never flips between the two.
    if (next.holds < holds && n <= next.holds * .95) return { kind: 'spare', text: next.holds === 1 ? `It all fits in one ${name} now.` : 'It fits in fewer batches now.', offers: [{ id: 'fewer', name: LOADS[to as keyof typeof LOADS].name, state: using({ loads: to }) }] };
  } else if (slab && n < .62 && at > 0) {
    const x = using({ size: sizes[at - 1]! }); if (fits(x)) return { kind: 'loose', text: `This won’t fill the ${name}.`, offers: [{ id: 'pan', name: `Use a ${SIZES[sizes[at - 1] as keyof typeof SIZES].name.toLowerCase()} ${name}`, state: x }] };
  }
  return null;
}
