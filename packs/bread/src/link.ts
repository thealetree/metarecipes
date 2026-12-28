import type { Id, State } from '../../../packages/engine/src/index.ts';

/*
 * A recipe as a short piece of text for a link. The link holds the recipe's own amounts, not a food's name,
 * so it stays the same recipe however the model or the foods change later.
 *
 * These lists are part of every link ever shared. Only ever add to the end of one. Never reorder, rename or remove.
 */
export const CONTROL_CODES = 'breadFlour plainFlour cakeFlour wholeWheat spelt rye semolina water milk egg butter oil topOil sugar honey yeast starter powder soda salt acid malt seeds herbs rub whip scald autolyse knead fold laminate rest rise cold proof thick dark bake lid griddle fry boil bath steam room altitude mixer'.split(' ');
export const TRAIT_CODES = 'stretchiness chewiness airiness holes tenderness moistness flakiness silkiness thickness crispness browning tanginess sweetness richness earthiness smokiness keeping forgiveness effort'.split(' ');
export const PICK_CODES: [string, string[]][] = [
  ['form', 'strands sheet case slab ring round loaf long disc'.split(' ')],
  ['source', 'home convection toaster airFryer pizzaOven gas electric induction griddle grill campfire coals campStove'.split(' ')],
  ['surface', 'rock stone steel castIron sheet metalPan dish dutchOven pot loafPan lidded muffinTin tartTin carbonSteel stainless nonstick tawa cloche wok steamer grate bare breadOven'.split(' ')],
  ['burner', 'home convection toaster airFryer pizzaOven gas electric induction griddle grill campfire coals campStove none'.split(' ')],
  ['pot', 'rock stone steel castIron sheet metalPan dish dutchOven pot loafPan lidded muffinTin tartTin carbonSteel stainless nonstick tawa cloche wok steamer grate bare breadOven'.split(' ')],
  ['size', 'small regular large'.split(' ')],
  ['loads', '2 3 4 5 6 one pair'.split(' ')],
];

const VERSION = '1', b = (x: string) => `bread:${x}`, n36 = (n: number) => n.toString(36);
/** `1.<amounts>.<choices>.<flour and time>.<knobs>`. An amount is its place in the list, then thousandths, both in base 36. */
export function toLink(s: State, knobs: Id[]): string {
  const amounts = CONTROL_CODES.flatMap((id, i) => (s.on[b(id)] === false ? [] : [`${n36(i).padStart(2, '0')}${n36(Math.round(s.amount[b(id)]! * 1000))}`])).join('-');
  const picks = PICK_CODES.map(([k, ids]) => n36(Math.max(0, ids.indexOf(s.pick[k]!))).padStart(2, '0')).join('');
  return [VERSION, amounts, picks, `${n36(Math.round((s.scale.by === 'flour' ? s.scale.value : s.scale.value * 75) * 10))}-${n36(Math.round(s.timeCeiling))}`, knobs.map(k => n36(TRAIT_CODES.indexOf(k)).padStart(2, '0')).join('')].join('.');
}
/** The shape of a recipe, unchecked: whoever calls this must still bring it into range. Null when the text is damaged or from a newer version. */
export function fromLink(text: string): { state: unknown; knobs: unknown } | null {
  if (text.length > 2000 || !/^1\.[0-9a-z-]+\.[0-9a-z]+\.[0-9a-z]+-[0-9a-z]+\.[0-9a-z]*$/.test(text)) return null;
  const [, amounts, picks, size, knobs] = text.split('.') as [string, string, string, string, string], pairs = (x: string) => x.match(/../g) ?? [];
  const on: Record<Id, boolean> = Object.fromEntries(CONTROL_CODES.map(id => [b(id), false])), amount: Record<Id, number> = {}, pick: Record<string, Id> = {};
  for (const x of amounts.split('-')) { const id = CONTROL_CODES[parseInt(x.slice(0, 2), 36)], v = parseInt(x.slice(2), 36); if (!id || !Number.isFinite(v)) return null; on[b(id)] = true; amount[b(id)] = v / 1000; }
  for (const [i, x] of pairs(picks).entries()) { const [k, ids] = PICK_CODES[i] ?? []; if (k) pick[k] = ids![parseInt(x, 36)] ?? ''; }
  const [flour, time] = size.split('-').map(x => parseInt(x, 36)) as [number, number];
  return { state: { v: 1, on, amount, pick, locks: [], timeCeiling: time, scale: { by: 'flour', value: flour / 10 } }, knobs: pairs(knobs).map(x => TRAIT_CODES[parseInt(x, 36)]) };
}
