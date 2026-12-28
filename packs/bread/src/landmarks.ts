import { blank, settle, type Pack, type State } from '../../../packages/engine/src/index.ts';

export type Landmark = {
  id: string; name: string; group: string; source: string;
  /** A few words for the name line, and the six knobs that say most about it. */
  about: string; knobs: string[];
  /** Source weights in grams; the engine must reproduce these within 2 percent. */
  grams: Record<string, number>;
  amount: Record<string, number>;
  pick: Record<string, string>;
  /** Total minutes the source cooks for, lowest and highest. */
  cook: [number, number];
};
const KA = 'https://www.kingarthurbaking.com/recipes/';
export const LANDMARKS: Landmark[] = [
  { id: 'eggNoodles', name: 'egg noodles', about: 'springy, rich, cut by hand', knobs: ['chewiness', 'stretchiness', 'tenderness', 'richness', 'silkiness', 'thickness'], group: 'Noodles', source: KA + 'fresh-pasta-recipe',
    grams: { plainFlour: 280, egg: 150, salt: 3 }, amount: { knead: 8, rest: 30, boil: 3.5, thick: 1.5 },
    pick: { form: 'strands', source: 'gas', surface: 'castIron' }, cook: [3, 4] },
  { id: 'focaccia', name: 'focaccia', about: 'golden, dimpled, soft inside', knobs: ['airiness', 'chewiness', 'crispness', 'browning', 'richness', 'moistness'], group: 'Pan breads', source: KA + 'big-and-bubbly-focaccia-recipe',
    grams: { plainFlour: 360, water: 284, salt: 9, sugar: 5, yeast: 3, oil: 18, topOil: 26 }, amount: { fold: 4, rise: 60, proof: 75, bake: 475, thick: 25, dark: 55 },
    pick: { form: 'slab', source: 'home', surface: 'metalPan' }, cook: [15, 18] },
  { id: 'bagels', name: 'bagels', about: 'dense, chewy, shiny outside', knobs: ['chewiness', 'airiness', 'crispness', 'browning', 'stretchiness', 'tenderness'], group: 'Boiled, then baked', source: KA + 'bagels-recipe',
    grams: { breadFlour: 480, water: 303, salt: 12, malt: 9, yeast: 9 }, amount: { knead: 12, rise: 75, proof: 30, boil: 3, bake: 425, thick: 28, dark: 55 },
    pick: { form: 'ring', source: 'home', surface: 'sheet' }, cook: [20, 25] },
  { id: 'pancakes', name: 'pancakes', about: 'thick, soft, a little sweet', knobs: ['airiness', 'tenderness', 'sweetness', 'richness', 'browning', 'thickness'], group: 'Griddled', source: KA + 'simply-perfect-pancakes-recipe',
    grams: { plainFlour: 180, milk: 283, egg: 100, butter: 43, powder: 8, salt: 4.5, sugar: 25 }, amount: { rest: 15, griddle: 375, thick: 8, dark: 50 },
    pick: { form: 'disc', source: 'gas', surface: 'castIron' }, cook: [3.5, 4] },
  { id: 'shortcrust', name: 'shortcrust', about: 'crumbly, buttery, crisp', knobs: ['crispness', 'flakiness', 'keeping', 'richness', 'browning', 'thickness'], group: 'Pastry', source: 'https://www.bbcgoodfood.com/recipes/basic-shortcrust-pastry',
    grams: { plainFlour: 250, butter: 125, water: 30, salt: 1 }, amount: { rest: 20, bake: 392, thick: 3.5, dark: 40 },
    pick: { form: 'case', source: 'home', surface: 'metalPan' }, cook: [22, 27] },
];
export const PICK = { form: 'round', source: 'home', surface: 'sheet', burner: 'gas', pot: 'pot' };

export function build(pack: Pack, l: Landmark): State {
  const s = blank(pack, { ...PICK, ...l.pick });
  const flour = Object.entries(l.grams).filter(([k]) => /Flour|wheat|Wheat|rye|spelt|semolina/.test(k)).reduce((t, [, g]) => t + g, 0);
  for (const id of [...Object.keys(l.grams), ...Object.keys(l.amount)]) s.on[`bread:${id}`] = true;
  for (const [id, g] of Object.entries(l.grams)) s.amount[`bread:${id}`] = g / flour * 100;
  for (const [id, v] of Object.entries(l.amount)) s.amount[`bread:${id}`] = v;
  s.scale = { by: 'flour', value: flour };
  const done = settle(pack, s).state;
  done.timeCeiling = Math.ceil(pack.minutes(done) / 15) * 15 + 30;
  return done;
}

let made: { l: Landmark; m: Record<string, number> }[] | null = null;
/** Nearest foods by feel and shape, closest first. */
export function nearest(pack: Pack, s: State) {
  made ??= LANDMARKS.map(l => ({ l, m: pack.measure(build(pack, l)) }));
  const m = pack.measure(s), keys = Object.keys(m).filter(k => !['effort', 'forgiveness', 'keeping'].includes(k));
  return made.map(({ l, m: o }) => ({ l, typical: o, distance: Math.sqrt(keys.reduce((t, k) => t + (m[k]! - o[k]!) ** 2, 0) / keys.length) + (l.pick['form'] === s.pick['form'] ? 0 : 14) }))
    .sort((x, y) => x.distance - y.distance);
}
