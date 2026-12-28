import type { Id } from '../../../packages/engine/src/index.ts';

export type Weight = 'g' | 'oz' | 'cup';
export type Heat = 'F' | 'C';
/** How weights, heat and lengths are written out. Recipes are always kept in grams and °F; only the words change. */
export type Say = { weight(g: number, id: Id): string; /** `least` is a safety minimum, so it only ever rounds up. */ temp(f: number, how?: 'oven' | 'least' | 'room'): string; inches(n: number): string };

/** Grams in a cup, from King Arthur's weight chart. Malt and herbs are worked out from a spoonful. */
const CUP: Record<string, number> = { breadFlour: 120, plainFlour: 120, cakeFlour: 120, wholeWheat: 113, spelt: 99, rye: 106, semolina: 163, water: 227, milk: 227, butter: 226, oil: 198, topOil: 198, sugar: 198, honey: 336, yeast: 144, starter: 234, powder: 192, soda: 288, salt: 288, acid: 224, malt: 144, seeds: 142, herbs: 48 };
const EGG = 50, PART = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
const mixed = (n: number, per: number) => { const x = Math.round(n * per), whole = Math.floor(x / per), part = PART[x % per * 8 / per]!; return `${whole || !part ? whole : ''}${part}`; };
function cups(g: number, id: Id): string {
  const what = id.replace('bread:', '');
  if (what === 'egg') { const n = mixed(Math.max(.25, g / EGG), 4); return `${n} egg${/^(1|[¼½¾])$/.test(n) ? '' : 's'}`; }
  const spoons = g / (CUP[what] ?? 227) * 16;
  if (spoons < 1) return spoons * 3 < 1 / 16 ? 'a pinch' : `${mixed(Math.max(.125, spoons * 3), 8)} tsp`;
  if (spoons < 3.75) return `${mixed(spoons, 2)} tbsp`;
  // Quarter cups, then whatever spoonfuls are left over.
  let quarters = Math.floor(spoons / 4 + 1e-6), left = Math.round(spoons - quarters * 4);
  if (left === 4) { quarters++; left = 0; }
  const cup = quarters ? `${mixed(quarters / 4, 4)} cup${quarters > 4 ? 's' : ''}` : '';
  return [cup, left ? `${left} tbsp` : ''].filter(Boolean).join(' + ');
}
export function measures(weight: Weight, heat: Heat): Say {
  const c = (f: number) => (f - 32) / 1.8;
  return {
    weight: (g, id) => (weight === 'cup' ? cups(g, id) : weight === 'oz' ? `${g / 28.35 < .95 ? +(g / 28.35).toFixed(2) : +(g / 28.35).toFixed(1)} oz` : g < 10 ? `${+g.toFixed(1)} g` : `${Math.round(g)} g`),
    temp: (f, how = 'oven') => { const v = heat === 'C' ? c(f) : f; return `${how === 'least' ? Math.ceil(v - 1e-6) : how === 'room' ? Math.round(v) : Math.round(v / 5) * 5}°${heat}`; },
    inches: n => (heat === 'C' ? `${Math.round(n * 2.54)} cm` : `${n} inch${n === 1 ? '' : 'es'}`),
  };
}
