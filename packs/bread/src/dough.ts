import { amt, isOn, type State } from '../../../packages/engine/src/index.ts';
import { PANTRY, type FoodId } from '../../../packages/pantry/src/index.ts';
import { FLOURS, INGREDIENTS, type Form } from './controls.ts';
import { source, surface, water as boilPoint } from './heat.ts';

const KEY: Record<string, string> = {};
const key = (id: string) => (KEY[id] ??= `bread:${id}`);
export const a = (s: State, id: string) => amt(s, key(id));
export const has = (s: State, id: string) => isOn(s, key(id));
export const sat = (x: number) => 1 - Math.exp(-Math.max(0, x));
export const sig = (x: number) => 1 / (1 + Math.exp(-x));

/** Each ingredient as grams per 100 g of all flour. Starter flour comes out of the added flour. */
export function parts(s: State): Record<FoodId, number> {
  const p = {} as Record<FoodId, number>;
  const added = 1 - a(s, 'starter') / 200;
  for (const id of INGREDIENTS) p[id] = a(s, id);
  for (const id of FLOURS) p[id] *= added;
  return p;
}
export function composition(p: Record<FoodId, number>) {
  const c = { water: 0, fat: 0, sugar: 0, protein: 0, starch: 0, total: 0 };
  for (const id of INGREDIENTS) {
    const g = p[id], f = PANTRY[id];
    c.water += g * f.water; c.fat += g * f.fat; c.sugar += g * f.sugar; c.protein += g * f.protein; c.starch += g * f.starch; c.total += g;
  }
  return c;
}

/** strength: gluten it can build. drinks: water for a normal dough, % (KAF and textbook ranges, rounded). bran: whole-grain flavor and bulk. */
const FLOUR = {
  breadFlour: { strength: 1, drinks: 62, bran: 0 }, plainFlour: { strength: .8, drinks: 58, bran: 0 }, cakeFlour: { strength: .45, drinks: 54, bran: 0 },
  wholeWheat: { strength: .72, drinks: 71, bran: 1 }, spelt: { strength: .55, drinks: 55, bran: .7 }, rye: { strength: .08, drinks: 82, bran: .95 }, semolina: { strength: .72, drinks: 60, bran: .25 },
} as const;
export const flourMix = (s: State) => {
  let strength = 0, drinks = 0, bran = 0;
  for (const id of FLOURS) { const x = a(s, id) / 100, f = FLOUR[id]; strength += x * f.strength; drinks += x * f.drinks; bran += x * f.bran; }
  return { strength, drinks, bran };
};

/** Relative yeast speed, 1 at its best temperature. Growth curve for S. cerevisiae: 2.8, 32.3, 45.4 °C. Using it for gas is reasoned. */
export function yeastRate(f: number) {
  const t = (f - 32) / 1.8, lo = 2.8, best = 32.3, hi = 45.4;
  if (t <= lo || t >= hi) return 0;
  return ((t - hi) * (t - lo) ** 2) / ((best - lo) * ((best - lo) * (t - best) - (best - hi) * (best + lo - 2 * t)));
}

export const form = (s: State) => (s.pick['form'] ?? 'round') as Form;
/** Butter rubbed into dry flour, rather than melted into a wet dough. */
export const rubbed = (s: State) => has(s, 'rub') || a(s, 'butter') >= 20 && hydration(s) < .62 * flourMix(s).drinks;
const WET = INGREDIENTS.filter(id => PANTRY[id].water > 0);
export function hydration(s: State) { let w = 0; for (const id of WET) w += a(s, id) * PANTRY[id].water; return w; }
export const isBatter = (s: State) => hydration(s) / flourMix(s).drinks > 1.75;
export const perishable = (s: State) => has(s, 'egg') || has(s, 'milk');

/** Minutes at room temperature after the wet ingredients go in. */
export const roomParts = (s: State) => ({
  fold: rubbed(s) ? 0 : a(s, 'fold') * 15, rest: rubbed(s) ? 0 : a(s, 'rest'), rise: a(s, 'rise'), proof: a(s, 'proof'),
});

export type Cook = { method: 'bake' | 'griddle' | 'fry' | 'boil' | 'steam'; minutes: number };
/** Minutes of heat needed to cook a boiled or steamed piece right through. Grows with thickness squared. */
export const boilThrough = (s: State) => (.7 + 1.25 * a(s, 'thick') ** 2 / (1 + a(s, 'thick') / 14)) * (1 + (212 - boilPoint(a(s, 'altitude'))) * .02);

/** Dry cooking: a crust part that depends on heat and color, and a part for heat to reach the middle. */
export function dryMinutes(s: State): number {
  const th = a(s, 'thick'), dark = a(s, 'dark') / 100, wet = Math.min(1.6, hydration(s) / 65);
  const top = surface(s.pick['surface']), src = source(s.pick['source']);
  if (has(s, 'bake')) {
    const T = a(s, 'bake'), push = 1 + .12 * (top.store - .3) + .08 * (top.conduct - .8) + .15 * (src.air - .1);
    return ((8 * Math.exp(-(T - 400) / 140) * (.6 + .8 * dark) + .58 * th * Math.exp(-(T - 400) / 260) * (.55 + .45 * wet)) / push) + (form(s) === 'case' ? 13.5 : 0);
  }
  if (has(s, 'griddle')) return 1.1 * (.5 + dark) + .052 * th ** 2 / (1 + th / 40) * Math.exp(-(a(s, 'griddle') - 375) / 200);
  if (has(s, 'fry')) return .8 * (.5 + dark) + .028 * th ** 2 / (1 + th / 40) * Math.exp(-(a(s, 'fry') - 360) / 200);
  return 0;
}

/** Baking in an oven, in something with a lid. Over coals the lid carries heat, so it always stays on there. */
export const lidded = (s: State) => { const top = surface(s.pick['surface']); return has(s, 'bake') && source(s.pick['source']).enclosed && top.steam >= .6 && !top.steamer; };
/** The share of the bake spent under the lid, 0 to 1. */
export const lidShare = (s: State) => (lidded(s) ? a(s, 'lid') / 100 : 0);

/** The shared middle layer. Every knob is read from these, for every food. */
export function dough(s: State) {
  const c = composition(parts(s)), mix = flourMix(s), wet = c.water / mix.drinks, th = a(s, 'thick');
  // How far the butter stays in cold pieces. Smooth, so the food never jumps where the method switches.
  const cold = has(s, 'rub') ? sig((a(s, 'butter') - 8) / 3) * (1 - .5 * sig((wet - 1.3) * 5)) : sig((.62 - wet) * 16) * sig((a(s, 'butter') - 18) / 3), src = source(s.pick['source']), top = surface(s.pick['surface']);
  const room = roomParts(s), roomH = (room.fold + room.rise + room.proof) / 60;

  // Gluten: flour strength, water and work or time, held back by fat, bran and flooding.
  const work = .1 + a(s, 'knead') / 8 + a(s, 'fold') * .25 + (a(s, 'autolyse') + a(s, 'rest') * (1 - .7 * cold)) / 150 + a(s, 'rise') / 240 + a(s, 'proof') / 300 + a(s, 'cold') / 30;
  const developed = sat(1.5 * work), hydrated = sig((wet - .5) * 10) / (1 + (wet / 1.95) ** 6);
  const short = sat((c.fat - a(s, 'topOil')) / 25); // oil on the outside never reaches the gluten
  const gluten = mix.strength * developed * hydrated * (1 - .75 * short) * (.9 + .05 * a(s, 'salt')) * (1 - .2 * mix.bran);
  const eggSet = sat(a(s, 'egg') / 45);

  // Gas: yeast by time and temperature, slowed by sugar and salt; powder and soda at once.
  const slow = 1 / (1 + (c.sugar / 22) ** 3) / (1 + (a(s, 'salt') / 4.5) ** 2);
  const power = (a(s, 'yeast') + a(s, 'starter') * .014) * slow * (1 + a(s, 'malt') * .04);
  const fermented = power * (roomH * yeastRate(a(s, 'room') + 4) * 1.1 + a(s, 'cold') * .035);
  const tired = 1 / (1 + (fermented / 7) ** 4);
  const sour = sat(a(s, 'acid') / 3 + a(s, 'starter') / 40);
  const chem = (a(s, 'powder') + a(s, 'soda') * 3 * (.35 + .65 * sour)) * (1 + a(s, 'altitude') / 25000);
  // Whipped egg holds air on its own, if the mix is loose enough to fold it through.
  const foam = .95 * sat(a(s, 'egg') / 45) * sat(a(s, 'whip') / 2.5) * sig((wet - 1.4) * 5);
  const open = sig((wet - 1.2) * 5);
  // A lid traps the dough's own steam. Most of the good is done in the first 20 minutes; after that it only softens and pales the crust.
  const cover = lidShare(s), early = lidded(s) ? sat(cover * dryMinutes(s) / 10) : 1, steam = top.steam * early;
  const oven = has(s, 'bake') ? .9 + .15 * Math.max(steam, src.steam) + .12 * top.store * top.conduct + .1 * sat((a(s, 'bake') - 350) / 120) : .9;
  const skin = 1 - .25 * (has(s, 'boil') && !!dryMinutes(s) ? sat(a(s, 'boil') / 1.5) : 0);
  const lift = sat(1.6 * fermented) * tired * gluten ** .6 * (.3 + .9 * open) * skin + .85 * sat(chem / 2.4) * (1 - .35 * short) * (.4 + .6 * sig((wet - .55) * 8)) + foam;
  const air = sat(1.65 * lift * oven) * sat(th / 4);

  // Cooking: how much water leaves, how brown and how dry the outside gets.
  // Big, uneven holes need gas, a wet, stretchy, lean dough and gentle hands. Kneading, fat, sugar, bran and a tight roll in a tin make them small and even.
  const yeasty = sat(1.6 * fermented) * tired, inner = Math.max(0, c.fat - a(s, 'topOil'));
  const roomy = { strands: 0, sheet: .3, case: 0, slab: .95, ring: .5, round: .92, loaf: .55, long: 1, disc: .8 }[form(s)];
  const holes = yeasty * sig((wet - 1.13) * 6) * Math.exp(-a(s, 'knead') / 13) * Math.exp(-(inner + c.sugar * .8) / 16) * (1 - .4 * mix.bran) * sig((gluten - .3) * 9) * sig((air - .3) * 9) * roomy;
  const mins = dryMinutes(s), dry = mins > 0, wetCook = (has(s, 'boil') || has(s, 'steam')) && !dry;
  const loss = !dry ? 0 : has(s, 'bake') ? sat(mins / (th * 1.7)) * (1 - .12 * cover) : has(s, 'griddle') ? sat(mins / (th * 4)) : sat(mins / (th * 2));
  const solids = 100 + c.fat + c.sugar;
  const kept = wetCook ? c.water + 95 * sat(3 / th + .5) * (has(s, 'boil') ? 1 : .4) : c.water * (1 - loss);
  const damp = kept / (kept + solids);
  const T = a(s, 'bake') || (has(s, 'griddle') ? a(s, 'griddle') + 40 : 0) || (has(s, 'fry') ? a(s, 'fry') + 60 : 0);
  const tint = 1 + Math.min(.6, c.sugar * .02) + (a(s, 'milk') + a(s, 'egg')) * .0015 + a(s, 'malt') * .05 + (has(s, 'boil') ? .08 : 0) + a(s, 'soda') * .15 + .4 * sat(a(s, 'bath') / 2);
  const brown = dry ? sat((.2 + 1.5 * a(s, 'dark') / 100) * sig((T - 330) / 45) * tint) * (1 - .5 * cover ** 9) : 0;
  // Early steam makes a thin, glassy skin that crackles. Never lifting the lid leaves it soft.
  const crackle = lidded(s) ? (1 + .24 * top.steam * early) * (1 - .62 * cover ** 9) : 1;
  const pieces = a(s, 'butter') / 50 * Math.exp(-a(s, 'knead') / 4) * cold;
  const layers = has(s, 'laminate') ? sat(a(s, 'laminate') / 1.6) * sat(a(s, 'butter') / 22) : 0;
  return { c, mix, wet, th, gluten, developed, short, eggSet, fermented, tired, sour, chem, open, air, holes, crackle, cover, mins, dry, wetCook, loss, damp, brown, pieces, layers, src, top };
}
/** How thin and thick each shape can go, in millimeters. */
export const formRange = (s: State) => ({
  strands: { min: .8, max: 6 }, sheet: { min: .8, max: 9 }, case: { min: 2, max: 7 }, slab: { min: 10, max: 60 },
  ring: { min: 12, max: 45 }, round: { min: 5, max: 70 }, loaf: { min: 30, max: 90 }, long: { min: 15, max: 60 }, disc: { min: 1, max: 25 },
}[form(s)]);
