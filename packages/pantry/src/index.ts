// Composition per gram. Values are rounded typical figures, not a lab analysis.
export type Food = { name: string; water: number; fat: number; sugar: number; protein: number; starch: number; allergens?: string[] };
const f = (name: string, water: number, fat: number, sugar: number, protein: number, starch: number, ...allergens: string[]): Food =>
  ({ name, water, fat, sugar, protein, starch, ...(allergens.length ? { allergens } : {}) });

// Flour is counted as dry, as bakers do: its own moisture is not part of hydration.
export const PANTRY = {
  breadFlour: f('Bread flour', 0, 0.015, 0.003, 0.127, 0.72, 'wheat'),
  plainFlour: f('All-purpose flour', 0, 0.01, 0.003, 0.11, 0.74, 'wheat'),
  cakeFlour: f('Cake flour', 0, 0.009, 0.003, 0.08, 0.77, 'wheat'),
  wholeWheat: f('Whole wheat flour', 0, 0.025, 0.004, 0.135, 0.6, 'wheat'),
  spelt: f('Spelt flour', 0, 0.024, 0.005, 0.14, 0.6, 'wheat'),
  rye: f('Rye flour', 0, 0.02, 0.01, 0.09, 0.62, 'rye'),
  semolina: f('Semolina', 0, 0.011, 0.004, 0.127, 0.7, 'wheat'),
  water: f('Water', 1, 0, 0, 0, 0),
  milk: f('Whole milk', 0.88, 0.033, 0.048, 0.033, 0, 'milk'),
  egg: f('Egg', 0.76, 0.095, 0.004, 0.126, 0, 'egg'),
  butter: f('Butter', 0.16, 0.81, 0.001, 0.009, 0, 'milk'),
  oil: f('Oil', 0, 1, 0, 0, 0),
  topOil: f('Oil for the outside', 0, 1, 0, 0, 0),
  sugar: f('Sugar', 0, 0, 1, 0, 0),
  honey: f('Honey', 0.17, 0, 0.82, 0.003, 0),
  yeast: f('Instant yeast', 0.05, 0.05, 0, 0.4, 0),
  starter: f('Sourdough starter', 0.5, 0.006, 0.002, 0.06, 0.36, 'wheat'),
  powder: f('Baking powder', 0, 0, 0, 0, 0.3),
  soda: f('Baking soda', 0, 0, 0, 0, 0),
  salt: f('Salt', 0, 0, 0, 0, 0),
  acid: f('Lemon juice or vinegar', 0.94, 0, 0.02, 0, 0),
  malt: f('Malt powder', 0.05, 0.01, 0.6, 0.06, 0.1, 'barley'),
  seeds: f('Seeds', 0.05, 0.48, 0.01, 0.19, 0.05, 'sesame'),
  herbs: f('Herbs', 0.7, 0.03, 0.01, 0.03, 0),
} as const satisfies Record<string, Food>;
export type FoodId = keyof typeof PANTRY;
