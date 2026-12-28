import type { Control } from '../../../packages/engine/src/index.ts';

const on = (id: string, name: string, unit: string, min: number, max: number, start: number, more: Partial<Control> = {}): Control =>
  ({ id: `bread:${id}`, name, unit, min, max, start, toggle: true, solve: true, ...more });
const fixed = (id: string, name: string, unit: string, min: number, max: number, start: number, more: Partial<Control> = {}): Control =>
  on(id, name, unit, min, max, start, { toggle: false, ...more });
const log = { log: true };

/** Ingredients are percent of all flour, counting the flour inside the starter. Flours are shares of 100. */
export const CONTROLS: Control[] = [
  on('breadFlour', 'Bread flour', '%', 1, 100, 100), on('plainFlour', 'All-purpose flour', '%', 1, 100, 100),
  on('cakeFlour', 'Cake flour', '%', 1, 100, 30), on('wholeWheat', 'Whole wheat flour', '%', 1, 100, 25),
  on('spelt', 'Spelt flour', '%', 1, 100, 25), on('rye', 'Rye flour', '%', 1, 100, 15), on('semolina', 'Semolina', '%', 1, 100, 25),

  on('water', 'Water', '%', 2, 200, 65, log), on('milk', 'Milk', '%', 2, 320, 20, log), on('egg', 'Egg', '%', 3, 160, 14, log),
  on('butter', 'Butter', '%', 1, 110, 8, log), on('oil', 'Oil', '%', .5, 60, 4, log), on('topOil', 'Oil for the outside', '%', .5, 12, 5, log),
  on('sugar', 'Sugar', '%', .5, 150, 4, log), on('honey', 'Honey', '%', .5, 30, 4, log),

  on('yeast', 'Instant yeast', '%', .05, 2.5, .7, log), on('starter', 'Sourdough starter', '%', 3, 60, 20, log),
  on('powder', 'Baking powder', '%', .5, 7, 4), on('soda', 'Baking soda', '%', .2, 1.6, .6),
  on('salt', 'Salt', '%', .1, 3.2, 2), on('acid', 'Lemon juice or vinegar', '%', .5, 6, 2, log),
  on('malt', 'Malt powder', '%', .3, 4, 1.5, log), on('seeds', 'Seeds', '%', 1, 25, 6, log), on('herbs', 'Herbs', '%', .2, 3, .8, log),

  on('rub', 'Cold butter, rubbed in', '', 1, 1, 1, { min: .99, max: 1, solve: false }), on('whip', 'Whipped eggs', 'min', 1, 10, 5, log),
  on('scald', 'Scalded flour', '% of flour', 4, 30, 8), on('autolyse', 'Flour and water rest', 'min', 15, 120, 30, log),
  on('knead', 'Kneading', 'min', 1, 18, 8, log), on('fold', 'Folds', 'sets', 1, 6, 4), on('laminate', 'Butter layers', 'folds', 1, 6, 3),
  on('rest', 'Resting', 'min', 5, 120, 30, log), on('rise', 'First rise', 'min', 20, 600, 60, log),
  on('cold', 'Fridge time', 'h', 4, 72, 16, log), on('proof', 'Second rise', 'min', 10, 240, 60, log),

  fixed('thick', 'Thickness', 'mm', .8, 90, 25, log), fixed('dark', 'How dark', '%', 0, 100, 50),
  on('bake', 'Baking', '°F', 300, 850, 425, log), on('lid', 'Lid on', '% of the bake', 10, 100, 60), on('griddle', 'Griddle', '°F', 300, 450, 375),
  on('fry', 'Deep frying', '°F', 340, 375, 360), on('boil', 'Boiling', 'min', .3, 20, 1, log), on('bath', 'Soda in the boiling water', '% of the water', .5, 6, 3, log), on('steam', 'Steaming', 'min', 4, 40, 12, log),

  fixed('room', 'Kitchen temperature', '°F', 50, 105, 72, { solve: false }),
  fixed('altitude', 'Altitude', 'ft', 0, 10000, 0, { solve: false }),
  on('mixer', 'Stand mixer', '', 1, 1, 1, { min: .99, max: 1, solve: false }),
];

export const FLOURS = ['breadFlour', 'plainFlour', 'cakeFlour', 'wholeWheat', 'spelt', 'rye', 'semolina'] as const;
export const INGREDIENTS = [...FLOURS, 'water', 'milk', 'egg', 'butter', 'oil', 'topOil', 'sugar', 'honey', 'yeast', 'starter', 'powder', 'soda', 'salt', 'acid', 'malt', 'seeds', 'herbs'] as const;

export const TRAITS = [
  ['stretchiness', 'Stretchiness'], ['chewiness', 'Chewiness'], ['airiness', 'Airiness'], ['holes', 'Hole size'], ['tenderness', 'Tenderness'], ['moistness', 'Moistness'],
  ['flakiness', 'Flakiness'], ['silkiness', 'Silkiness'], ['thickness', 'Thickness'], ['crispness', 'Crispness'], ['browning', 'Browning'],
  ['tanginess', 'Tanginess'], ['sweetness', 'Sweetness'], ['richness', 'Richness'], ['earthiness', 'Earthiness'], ['smokiness', 'Smokiness'],
  ['keeping', 'Stays fresh'], ['forgiveness', 'Forgiveness'], ['effort', 'Effort'],
].map(([id, name]) => ({ id: id!, name: name! }));

export const FORMS = ['strands', 'sheet', 'case', 'slab', 'ring', 'round', 'loaf', 'long', 'disc'] as const;
export type Form = (typeof FORMS)[number];
