import { loaded } from './room.ts';
import { blank, settle, type Pack, type State } from '../../../packages/engine/src/index.ts';
import { TYPICAL } from './typical.ts';

/**
 * Each food is the middle of many published recipes, not a copy of one. Proportions are percent of all flour,
 * read by scripts/ from the recipes listed in docs/recipes.json; typical.ts holds the spread between cooks.
 */
export type Landmark = {
  id: string; name: string; group: string;
  /** A few words for the name line, and the six knobs that say most about it. */
  about: string; knobs: string[];
  flour: number;
  amount: Record<string, number>;
  pick: Record<string, string>;
  /** Which drawing it gets while it keeps its own shape. */
  look: string;
  /** Minutes over or in the main heat that cooks report, lowest and highest. */
  cook: [number, number];
};
const K = {
  bread: ['holes', 'airiness', 'chewiness', 'crispness', 'browning', 'moistness'], soft: ['airiness', 'tenderness', 'richness', 'sweetness', 'browning', 'moistness'],
  flat: ['chewiness', 'tenderness', 'thickness', 'browning', 'richness', 'airiness'], noodle: ['chewiness', 'stretchiness', 'silkiness', 'richness', 'thickness', 'tenderness'],
  short: ['crispness', 'flakiness', 'richness', 'browning', 'keeping', 'thickness'], cake: ['airiness', 'sweetness', 'richness', 'moistness', 'browning', 'tenderness'], quick: ['flakiness', 'tenderness', 'richness', 'airiness', 'browning', 'sweetness'],
};
const at = (form: string, source = 'home', surface = 'sheet', more = {}) => ({ form, source, surface, ...more });
const food = (id: string, name: string, group: string, about: string, knobs: string[], flour: number, amount: Record<string, number>, pick: Record<string, string>, cook: [number, number]): Landmark => ({ id, name, group, about, knobs, flour, amount, pick, cook, look: LOOK[id]! });

const LOOK: Record<string, string> = { eggNoodles: 'noodles', handPulled: 'pulled', dumplings: 'dumplings', steamedBuns: 'steamed', tortillas: 'wrap', roti: 'wrap', paratha: 'flaky', naan: 'naan', pita: 'pita', pizza: 'pizza', bannock: 'bannock', focaccia: 'slab', ciabatta: 'ciabatta', panDeCristal: 'cristal', sourdough: 'rustic', baguette: 'baguette', sandwichLoaf: 'tin', wholeWheat: 'tin', ryeBread: 'boule', milkBread: 'humps', burgerBuns: 'bun', brioche: 'humps', challah: 'braid', bagels: 'ring', pretzels: 'pretzel', biscuits: 'biscuit', scones: 'scone', sodaBread: 'soda', pancakes: 'stack', crepes: 'crepes', englishMuffins: 'muffin', crackers: 'crackers', shortcrust: 'tart', croissants: 'croissant', sponge: 'layerCake', butterCake: 'frosted', poundCake: 'tin', doughnuts: 'doughnut' };
export const LANDMARKS: Landmark[] = [
  food('sourdough', 'rustic loaf', 'Loaves', 'sourdough, crusty, tangy, open', ['holes', 'tanginess', 'airiness', 'chewiness', 'crispness', 'browning'], 500, { breadFlour: 82, wholeWheat: 18, water: 69, starter: 18, salt: 1.9, autolyse: 45, fold: 4, rise: 210, cold: 12, thick: 50, bake: 460, lid: 60, dark: 75 }, at('round', 'home', 'dutchOven'), [28, 45]),
  food('focaccia', 'focaccia', 'Loaves', 'golden, dimpled, soft inside', ['holes', 'airiness', 'chewiness', 'crispness', 'browning', 'richness'], 400, { breadFlour: 50, plainFlour: 50, water: 77, oil: 9, topOil: 7, yeast: 1.5, salt: 2, sugar: 1.6, fold: 3, rise: 60, proof: 60, thick: 28, bake: 435, dark: 55 }, at('slab', 'home', 'metalPan'), [18, 27]),
  food('ciabatta', 'ciabatta', 'Loaves', 'open, crisp, very light', K.bread, 450, { breadFlour: 78, plainFlour: 22, water: 74, oil: 3, yeast: .8, salt: 2, starter: 20, fold: 3, rise: 100, proof: 55, thick: 30, bake: 450, dark: 60 }, at('long', 'home', 'stone'), [19, 26]),
  food('panDeCristal', 'pan de cristal', 'Loaves', 'glassy crust, huge holes', K.bread, 450, { breadFlour: 100, water: 100, oil: 2.8, yeast: .5, salt: 2, autolyse: 20, fold: 5, rise: 80, proof: 120, thick: 37, bake: 475, dark: 75 }, at('long', 'home', 'stone'), [24, 31]),
  food('baguette', 'baguette', 'Loaves', 'crackly outside, tender inside', K.bread, 500, { plainFlour: 92, breadFlour: 8, water: 67, salt: 2, yeast: .5, knead: 5, fold: 2, rise: 150, proof: 50, thick: 40, bake: 465, dark: 70 }, at('long', 'home', 'stone'), [22, 29]),
  food('sandwichLoaf', 'sandwich loaf', 'Loaves', 'soft, even, everyday', ['holes', 'airiness', 'tenderness', 'richness', 'sweetness', 'browning'], 400, { plainFlour: 100, water: 62, butter: 10.5, sugar: 7, yeast: 1.5, salt: 2, knead: 8, rise: 85, proof: 60, thick: 37, bake: 370, dark: 45 }, at('loaf', 'home', 'loafPan'), [28, 38]),
  food('wholeWheat', 'whole wheat loaf', 'Loaves', 'nutty, hearty, a touch sweet', ['earthiness', 'airiness', 'tenderness', 'moistness', 'sweetness', 'browning'], 420, { wholeWheat: 100, water: 72, honey: 14, butter: 11, yeast: 1.6, salt: 2.1, rest: 25, knead: 8, rise: 90, proof: 60, thick: 36, bake: 365, dark: 50 }, at('loaf', 'home', 'loafPan'), [28, 40]),
  food('ryeBread', 'rye bread', 'Loaves', 'dark, dense, earthy', ['earthiness', 'tanginess', 'moistness', 'airiness', 'chewiness', 'browning'], 500, { breadFlour: 66, rye: 34, water: 73, starter: 14, yeast: .9, salt: 2, honey: 4, knead: 7, rise: 110, proof: 55, thick: 46, bake: 440, dark: 60 }, at('round', 'home', 'stone'), [28, 45]),
  food('milkBread', 'milk bread', 'Loaves', 'feathery, milky, sweet', K.soft, 360, { breadFlour: 100, milk: 54, water: 10, egg: 15, sugar: 13, butter: 14.5, yeast: 1.9, salt: 1.8, scald: 6, knead: 12, rise: 65, proof: 50, thick: 33, bake: 355, dark: 45 }, at('loaf', 'home', 'loafPan'), [28, 40]),
  food('burgerBuns', 'burger buns', 'Loaves', 'soft, squashy, golden', K.soft, 420, { plainFlour: 100, water: 51, egg: 13, butter: 12, sugar: 7.5, yeast: 1.9, salt: 1.8, seeds: 2, knead: 8, rise: 65, proof: 45, thick: 18, bake: 380, dark: 50 }, at('round'), [14, 21]),
  food('brioche', 'brioche', 'Loaves', 'rich, golden, cake-soft', K.soft, 340, { plainFlour: 100, egg: 56, butter: 52, water: 16, sugar: 11, yeast: 1.4, salt: 1.5, knead: 14, rise: 45, cold: 10, proof: 65, thick: 33, bake: 370, dark: 60 }, at('loaf', 'home', 'loafPan'), [24, 38]),
  food('challah', 'challah', 'Loaves', 'braided, eggy, tender', K.soft, 490, { plainFlour: 100, water: 35, egg: 23, oil: 11.5, honey: 13, yeast: 1.7, salt: 1.9, knead: 8, rise: 65, proof: 50, thick: 33, bake: 370, dark: 55 }, at('long'), [25, 35]),

  food('eggNoodles', 'egg noodles', 'Noodles and dumplings', 'springy, rich, cut by hand', K.noodle, 280, { plainFlour: 100, egg: 54, salt: 1.1, knead: 9, rest: 30, thick: 1.5, boil: 3.5 }, at('strands', 'gas', 'castIron'), [3, 4]),
  food('handPulled', 'hand-pulled noodles', 'Noodles and dumplings', 'long, stretchy, very chewy', K.noodle, 400, { breadFlour: 100, water: 50, salt: .9, oil: 4, knead: 9, rest: 40, thick: 2, boil: 3 }, at('strands', 'gas', 'castIron'), [2, 7]),
  food('dumplings', 'dumpling wrappers', 'Noodles and dumplings', 'thin, silky, tender', K.noodle, 300, { plainFlour: 100, water: 58, salt: 1.2, knead: 8, rest: 25, thick: 1.2, boil: 3 }, at('sheet', 'gas', 'castIron'), [2, 6]),
  food('steamedBuns', 'steamed buns', 'Noodles and dumplings', 'fluffy, pale, faintly sweet', ['airiness', 'tenderness', 'sweetness', 'moistness', 'chewiness', 'richness'], 360, { plainFlour: 100, water: 54, sugar: 5, yeast: 1.2, oil: 4, salt: .8, knead: 9, rise: 60, proof: 20, thick: 28, steam: 15 }, at('round', 'gas', 'castIron', { pot: 'steamer' }), [12, 18]),

  food('tortillas', 'flour tortillas', 'Flatbreads', 'thin, soft, foldable', K.flat, 300, { plainFlour: 100, water: 58, butter: 17, powder: 1.3, salt: 1.5, knead: 2, rest: 30, thick: 1.6, griddle: 400, dark: 25 }, at('disc', 'gas', 'castIron'), [.8, 2]),
  food('roti', 'roti', 'Flatbreads', 'soft, nutty, freckled', ['earthiness', 'tenderness', 'chewiness', 'browning', 'thickness', 'moistness'], 240, { wholeWheat: 100, water: 68, oil: 8, salt: 1.5, knead: 5, rest: 25, thick: 1.8, griddle: 425, dark: 35 }, at('disc', 'gas', 'tawa'), [.8, 2]),
  food('paratha', 'paratha', 'Flatbreads', 'flaky, buttery, crisp-edged', ['flakiness', 'crispness', 'richness', 'earthiness', 'browning', 'thickness'], 360, { wholeWheat: 100, water: 68, butter: 15, salt: 1.2, sugar: 1.2, knead: 5, rest: 30, laminate: 2, thick: 4, griddle: 400, dark: 60 }, at('disc', 'gas', 'tawa'), [1.5, 4]),
  food('naan', 'naan', 'Flatbreads', 'pillowy, blistered, a little tangy', K.flat, 300, { plainFlour: 100, water: 50, milk: 22, butter: 11, yeast: 1.4, sugar: 2, salt: 1.6, acid: .8, knead: 5, rise: 60, rest: 20, thick: 6, griddle: 450, dark: 60 }, at('disc', 'gas', 'castIron'), [1.5, 4]),
  food('pita', 'pita', 'Flatbreads', 'light, hollow, chewy', K.flat, 360, { plainFlour: 60, breadFlour: 40, water: 67, oil: 6, yeast: 1.1, sugar: 1.6, salt: 1.9, knead: 7, rise: 60, rest: 10, thick: 6, bake: 490, dark: 20 }, at('disc', 'home', 'stone'), [3, 7]),
  food('pizza', 'pizza', 'Flatbreads', 'crisp under, chewy rim', ['chewiness', 'crispness', 'airiness', 'browning', 'thickness', 'richness'], 400, { breadFlour: 50, plainFlour: 50, water: 65, salt: 2.4, yeast: 1, oil: 5, sugar: 1.5, knead: 6, rise: 90, rest: 15, thick: 7, bake: 510, dark: 65 }, at('disc', 'home', 'stone'), [6, 13]),
  food('bannock', 'campfire bannock', 'Flatbreads', 'rustic, quick, smoky', ['smokiness', 'tenderness', 'crispness', 'thickness', 'richness', 'airiness'], 300, { plainFlour: 100, water: 66, oil: 5.5, powder: 3.3, salt: 1.2, thick: 18, griddle: 340, dark: 60 }, at('disc', 'campfire', 'castIron'), [10, 20]),

  food('bagels', 'bagels', 'Boiled, then baked', 'dense, chewy, shiny outside', ['chewiness', 'airiness', 'crispness', 'browning', 'stretchiness', 'thickness'], 480, { breadFlour: 100, water: 56, salt: 1.8, malt: 3, yeast: .9, knead: 9, rise: 80, proof: 30, thick: 27, boil: 1.5, bake: 450, dark: 55 }, at('ring'), [16, 23]),
  food('pretzels', 'soft pretzels', 'Boiled, then baked', 'mahogany, chewy, salty', ['browning', 'chewiness', 'crispness', 'airiness', 'richness', 'thickness'], 360, { breadFlour: 100, water: 62, butter: 8, sugar: 2, yeast: 1.3, salt: 1.8, malt: 1.5, knead: 7, rise: 50, thick: 18, boil: .5, bath: 4, bake: 450, dark: 60 }, at('ring'), [10, 16]),

  food('biscuits', 'biscuits', 'Quick breads', 'tall, flaky, buttery', K.quick, 340, { plainFlour: 100, milk: 72, butter: 42, powder: 5, sugar: 5, salt: 2, acid: 1.5, rub: 1, thick: 18, bake: 425, dark: 40 }, at('round'), [13, 19]),
  food('scones', 'scones', 'Quick breads', 'crumbly, sweet, soft', K.quick, 320, { plainFlour: 100, milk: 50, butter: 32, egg: 16, sugar: 18, powder: 4, salt: 1.1, rub: 1, thick: 18, bake: 400, dark: 45 }, at('round'), [13, 21]),
  food('sodaBread', 'soda bread', 'Quick breads', 'craggy, tangy, fast', ['tanginess', 'crispness', 'tenderness', 'earthiness', 'moistness', 'browning'], 440, { plainFlour: 78, wholeWheat: 22, milk: 82, acid: 3.5, soda: 1.2, salt: 1.2, sugar: 5, butter: 6, rub: 1, thick: 55, bake: 395, dark: 60 }, at('round'), [35, 52]),

  food('pancakes', 'pancakes', 'From the griddle', 'thick, soft, a little sweet', ['airiness', 'tenderness', 'sweetness', 'richness', 'browning', 'thickness'], 200, { plainFlour: 100, milk: 140, egg: 34, butter: 20, sugar: 13, powder: 5, salt: 1.4, rest: 5, thick: 8, griddle: 375, dark: 50 }, at('disc', 'gas', 'castIron'), [3, 5]),
  food('crepes', 'crêpes', 'From the griddle', 'lacy, thin, buttery', ['thickness', 'tenderness', 'richness', 'browning', 'sweetness', 'silkiness'], 200, { plainFlour: 100, milk: 245, egg: 72, butter: 22, sugar: 8, salt: 1.2, rest: 40, thick: 1.6, griddle: 375, dark: 40 }, at('disc', 'gas', 'carbonSteel'), [.7, 2]),
  food('englishMuffins', 'English muffins', 'From the griddle', 'craggy, chewy, toastable', ['airiness', 'chewiness', 'browning', 'thickness', 'tenderness', 'moistness'], 360, { breadFlour: 60, plainFlour: 40, milk: 40, water: 42, butter: 7, sugar: 3, yeast: 1.3, salt: 1.9, knead: 5, rise: 75, proof: 25, thick: 22, griddle: 340, dark: 50 }, at('disc', 'gas', 'castIron'), [12, 26]),

  food('crackers', 'crackers', 'Pastry and crackers', 'thin, dry, snappy', K.short, 250, { plainFlour: 60, wholeWheat: 40, water: 42, oil: 17, salt: 1.9, seeds: 5, rest: 30, thick: 1.8, bake: 385, dark: 55 }, at('sheet'), [9, 17]),
  food('shortcrust', 'shortcrust', 'Pastry and crackers', 'crumbly, buttery, crisp', K.short, 250, { plainFlour: 100, butter: 68, water: 22, salt: 1.2, sugar: 2, rub: 1, rest: 45, thick: 3.5, bake: 380, dark: 40 }, at('case', 'home', 'tartTin'), [20, 30]),
  food('croissants', 'croissants', 'Pastry and crackers', 'shattering, layered, rich', ['flakiness', 'crispness', 'richness', 'airiness', 'browning', 'sweetness'], 500, { plainFlour: 60, breadFlour: 40, water: 34, milk: 24, butter: 60, sugar: 10, yeast: 1.7, salt: 2, knead: 5, cold: 8, laminate: 3, proof: 90, thick: 24, bake: 400, dark: 65 }, at('round'), [17, 28]),

  food('sponge', 'sponge cake', 'Cakes and doughnuts', 'airy, bouncy, light', K.cake, 160, { cakeFlour: 100, egg: 160, sugar: 112, oil: 25, water: 15, salt: 1.2, powder: 1, whip: 8, thick: 23, bake: 345, dark: 35 }, at('slab', 'home', 'metalPan'), [24, 38]),
  food('butterCake', 'butter cake', 'Cakes and doughnuts', 'tender, golden, sweet', K.cake, 260, { plainFlour: 100, sugar: 100, butter: 72, egg: 47, milk: 82, powder: 3.2, salt: 1.2, thick: 24, bake: 350, dark: 40 }, at('slab', 'home', 'metalPan'), [26, 38]),
  food('poundCake', 'pound cake', 'Cakes and doughnuts', 'dense, buttery, fine', K.cake, 240, { plainFlour: 100, sugar: 118, butter: 88, egg: 80, milk: 34, powder: 1.9, salt: 1.5, thick: 44, bake: 345, dark: 55 }, at('loaf', 'home', 'loafPan'), [45, 65]),
  food('doughnuts', 'doughnuts', 'Cakes and doughnuts', 'golden, plush, fried', ['airiness', 'sweetness', 'richness', 'crispness', 'browning', 'tenderness'], 360, { plainFlour: 100, milk: 45, water: 10, egg: 18, butter: 15, sugar: 18, yeast: 1.8, salt: 1.2, knead: 7, rise: 80, proof: 35, thick: 12, fry: 355, dark: 50 }, at('ring', 'gas', 'castIron'), [2.5, 4.5]),
];
export const PICK = { form: 'round', source: 'home', surface: 'sheet', burner: 'gas', pot: 'pot', size: 'regular', loads: 'one' };

export function build(pack: Pack, l: Landmark): State {
  const s = blank(pack, { ...PICK, ...l.pick });
  for (const [id, v] of Object.entries(l.amount)) { s.on[`bread:${id}`] = true; s.amount[`bread:${id}`] = v; }
  s.scale = { by: 'flour', value: l.flour };
  const done = loaded(settle(pack, s).state);
  done.timeCeiling = Math.ceil(pack.minutes(done) / 15) * 15 + 30;
  return done;
}
export const typical = (l: Landmark) => TYPICAL[l.id]!;

const WAYS = ['boil', 'steam', 'fry', 'griddle', 'bake', 'laminate', 'rub', 'whip', 'bath'].map(x => `bread:${x}`);
let made: { l: Landmark; s: State; m: Record<string, number> }[] | null = null;
export const known = (pack: Pack) => (made ??= LANDMARKS.map(l => { const s = build(pack, l); return { l, s, m: pack.measure(s) }; }));
/** Nearest foods by feel, shape and method, closest first. */
export function nearest(pack: Pack, s: State) {
  const m = pack.measure(s), keys = Object.keys(m).filter(k => !['effort', 'forgiveness', 'keeping', 'smokiness'].includes(k));
  return known(pack).map(({ l, s: o, m: n }) => ({ l, typical: n, distance: Math.sqrt(keys.reduce((t, k) => t + (m[k]! - n[k]!) ** 2, 0) / keys.length)
    + (o.pick['form'] === s.pick['form'] ? 0 : 5) + WAYS.reduce((t, w) => t + (o.on[w] === s.on[w] ? 0 : 3), 0) })).sort((x, y) => x.distance - y.distance);
}
