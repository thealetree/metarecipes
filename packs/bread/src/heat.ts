// Every source and surface is a row of the same properties. Nothing may test for one by name.
// Temperatures are °F. Figures marked in docs/RESEARCH.md are sourced; the rest are reasoned estimates.
export type Source = {
  name: string;
  min: number; max: number;
  /** 0 = no idea, 1 = a good thermostat. */
  control: number;
  /** Closed in, so food can bake from all sides. */
  enclosed: boolean;
  /** Heats a pan or pot from below. */
  open: boolean;
  below: number; above: number; air: number;
  steam: number; even: number;
  /** Usable width and food height, inches and millimeters. */
  width: number; height: number;
  warm: number; smoke: number;
  /** Bare flame or coals: glass and ceramic would crack. */
  flame: boolean;
  /** Works only with magnetic pans. */
  magnetic?: boolean;
  /** Too tight for glass or ceramic. */
  tight?: boolean;
  /** Has its own cooking plate, so pots don't go on it. */
  plate?: boolean;
  /** Gives loose coals that can go on a lid, so a covered pot bakes from above too. */
  embers?: boolean;
  /** Burns fuel that gives off carbon monoxide: outdoors only. */
  outdoors?: boolean;
};
export const SOURCES = {
  home: { name: 'Home oven', min: 170, max: 550, control: .9, enclosed: true, open: false, below: .55, above: .5, air: .1, steam: .3, even: .75, width: 16, height: 200, warm: 20, smoke: 0, flame: false },
  convection: { name: 'Convection oven', min: 170, max: 550, control: .9, enclosed: true, open: false, below: .5, above: .5, air: .8, steam: .1, even: .85, width: 16, height: 200, warm: 15, smoke: 0, flame: false },
  toaster: { name: 'Toaster oven', min: 150, max: 450, control: .6, enclosed: true, open: false, below: .55, above: .65, air: .2, steam: .1, even: .5, width: 10, height: 80, warm: 8, smoke: 0, flame: false, tight: true },
  airFryer: { name: 'Air fryer', min: 180, max: 400, control: .75, enclosed: true, open: false, below: .3, above: .7, air: 1, steam: .05, even: .6, width: 8, height: 70, warm: 4, smoke: 0, flame: false, tight: true },
  pizzaOven: { name: 'Pizza oven', min: 400, max: 900, control: .45, enclosed: true, open: false, below: .8, above: .9, air: .2, steam: .2, even: .35, width: 13, height: 90, warm: 30, smoke: .3, flame: true, outdoors: true },
  gas: { name: 'Gas burner', min: 200, max: 600, control: .6, enclosed: false, open: true, below: .9, above: 0, air: 0, steam: 0, even: .55, width: 11, height: 60, warm: 4, smoke: 0, flame: true },
  electric: { name: 'Electric burner', min: 200, max: 550, control: .55, enclosed: false, open: true, below: .9, above: 0, air: 0, steam: 0, even: .65, width: 10, height: 60, warm: 6, smoke: 0, flame: false },
  induction: { name: 'Induction burner', min: 180, max: 550, control: .8, enclosed: false, open: true, below: .95, above: 0, air: 0, steam: 0, even: .65, width: 10, height: 60, warm: 2, smoke: 0, flame: false, magnetic: true },
  griddle: { name: 'Electric griddle', min: 200, max: 400, control: .8, enclosed: false, open: true, below: .85, above: 0, air: 0, steam: 0, even: .8, width: 18, height: 40, warm: 8, smoke: 0, flame: false, plate: true },
  grill: { name: 'Grill', min: 250, max: 650, control: .45, enclosed: false, open: true, below: .9, above: .2, air: .2, steam: 0, even: .4, width: 18, height: 100, warm: 15, smoke: .5, flame: true, embers: true, outdoors: true },
  campfire: { name: 'Campfire', min: 250, max: 700, control: .1, enclosed: false, open: true, below: .9, above: .1, air: .2, steam: 0, even: .2, width: 14, height: 100, warm: 45, smoke: 1, flame: true, embers: true, outdoors: true },
  coals: { name: 'Coals', min: 250, max: 600, control: .25, enclosed: false, open: true, below: .9, above: .1, air: .05, steam: 0, even: .4, width: 14, height: 100, warm: 40, smoke: .7, flame: true, embers: true, outdoors: true },
  campStove: { name: 'Camp stove', min: 250, max: 550, control: .35, enclosed: false, open: true, below: .9, above: 0, air: .1, steam: 0, even: .35, width: 8, height: 60, warm: 3, smoke: 0, flame: true, outdoors: true },
} as const satisfies Record<string, Source>;
export type SourceId = keyof typeof SOURCES;

export type Surface = {
  name: string;
  /** How much heat it stores and how fast it gives it up. */
  store: number; conduct: number;
  steam: number;
  /** A lid that can carry heat, so it bakes over an open fire. */
  covered: boolean;
  /** Solid enough to cook on, and has sides to hold batter or liquid. */
  solid: boolean; sides: boolean; deep: boolean;
  /** Height of the sides in millimeters, 0 for none. */
  wall: number;
  /** Holds food over boiling water rather than in it. */
  steamer?: boolean;
  maxF: number; width: number;
  flame: boolean; oven: boolean; magnetic: boolean;
  brittle: boolean; warm: number; smoke: number;
  care?: string;
};
export const SURFACES = {
  rock: { name: 'Hot rock', store: 1, conduct: .5, steam: 0, covered: false, solid: true, sides: false, deep: false, wall: 0, maxF: 600, width: 10, flame: true, oven: false, magnetic: false, brittle: false, warm: 45, smoke: .1, care: 'Use a dry, solid rock from high ground. River, wet or crumbly rock can burst when heated. Warm it slowly and stand back.' },
  stone: { name: 'Baking stone', store: .8, conduct: .45, steam: 0, covered: false, solid: true, sides: false, deep: false, wall: 0, maxF: 900, width: 14, flame: false, oven: true, magnetic: false, brittle: true, warm: 45, smoke: 0, care: 'Heat the stone along with the oven. A cold stone can crack in a hot oven.' },
  steel: { name: 'Baking steel', store: .95, conduct: .95, steam: 0, covered: false, solid: true, sides: false, deep: false, wall: 0, maxF: 900, width: 14, flame: true, oven: true, magnetic: true, brittle: false, warm: 45, smoke: 0 },
  castIron: { name: 'Cast iron pan', store: .8, conduct: .7, steam: .05, covered: false, solid: true, sides: true, deep: false, wall: 50, maxF: 700, width: 10, flame: true, oven: true, magnetic: true, brittle: false, warm: 8, smoke: 0 },
  sheet: { name: 'Sheet pan', store: .25, conduct: .8, steam: 0, covered: false, solid: true, sides: true, deep: false, wall: 20, maxF: 500, width: 15, flame: false, oven: true, magnetic: false, brittle: false, warm: 0, smoke: 0 },
  metalPan: { name: 'Metal cake pan', store: .3, conduct: .8, steam: .1, covered: false, solid: true, sides: true, deep: false, wall: 50, maxF: 500, width: 9, flame: false, oven: true, magnetic: false, brittle: false, warm: 0, smoke: 0 },
  dish: { name: 'Glass or ceramic dish', store: .5, conduct: .25, steam: .1, covered: false, solid: true, sides: true, deep: false, wall: 60, maxF: 425, width: 9, flame: false, oven: true, magnetic: false, brittle: true, warm: 0, smoke: 0, care: 'Let the dish reach room temperature first, heat the oven fully before it goes in, and never set it on a hot stone or a cold, wet surface.' },
  dutchOven: { name: 'Dutch oven', store: .9, conduct: .6, steam: .9, covered: true, solid: true, sides: true, deep: true, wall: 110, maxF: 500, width: 10, flame: true, oven: true, magnetic: true, brittle: false, warm: 40, smoke: 0 },
  pot: { name: 'Pot', store: .3, conduct: .8, steam: .2, covered: false, solid: true, sides: true, deep: true, wall: 140, maxF: 500, width: 9, flame: true, oven: false, magnetic: true, brittle: false, warm: 0, smoke: 0 },
  loafPan: { name: 'Loaf tin', store: 0.3, conduct: 0.8, steam: 0.1, covered: false, solid: true, sides: true, deep: false, wall: 70, maxF: 500, width: 9, flame: false, oven: true, magnetic: false, brittle: false, warm: 0, smoke: 0 },
  lidded: { name: 'Lidded loaf tin', store: 0.35, conduct: 0.75, steam: 0.7, covered: false, solid: true, sides: true, deep: false, wall: 100, maxF: 450, width: 13, flame: false, oven: true, magnetic: false, brittle: false, warm: 0, smoke: 0 },
  muffinTin: { name: 'Muffin tin', store: 0.3, conduct: 0.8, steam: 0.1, covered: false, solid: true, sides: true, deep: false, wall: 32, maxF: 450, width: 13, flame: false, oven: true, magnetic: false, brittle: false, warm: 0, smoke: 0 },
  tartTin: { name: 'Tart tin', store: 0.25, conduct: 0.8, steam: 0, covered: false, solid: true, sides: true, deep: false, wall: 25, maxF: 500, width: 10, flame: false, oven: true, magnetic: false, brittle: false, warm: 0, smoke: 0 },
  carbonSteel: { name: 'Carbon steel pan', store: 0.55, conduct: 0.85, steam: 0.05, covered: false, solid: true, sides: true, deep: false, wall: 40, maxF: 700, width: 11, flame: true, oven: true, magnetic: true, brittle: false, warm: 4, smoke: 0 },
  stainless: { name: 'Stainless steel pan', store: 0.45, conduct: 0.8, steam: 0.05, covered: false, solid: true, sides: true, deep: false, wall: 50, maxF: 500, width: 11, flame: true, oven: true, magnetic: true, brittle: false, warm: 4, smoke: 0 },
  nonstick: { name: 'Nonstick pan', store: 0.3, conduct: 0.85, steam: 0.05, covered: false, solid: true, sides: true, deep: false, wall: 45, maxF: 450, width: 11, flame: true, oven: false, magnetic: false, brittle: false, warm: 2, smoke: 0, care: 'Keep a nonstick pan at medium heat, and never heat it empty. Overheated coatings give off harmful fumes.' },
  tawa: { name: 'Tawa', store: 0.6, conduct: 0.75, steam: 0, covered: false, solid: true, sides: false, deep: false, wall: 4, maxF: 700, width: 11, flame: true, oven: false, magnetic: true, brittle: false, warm: 6, smoke: 0 },
  // Cast iron: the loaf sits on a shallow base and the tall dome goes over it.
  breadOven: { name: 'Bread oven', store: .9, conduct: .65, steam: .92, covered: false, solid: true, sides: true, deep: false, wall: 110, maxF: 500, width: 10, flame: false, oven: true, magnetic: false, brittle: false, warm: 40, smoke: 0 },
  cloche: { name: 'Clay cloche', store: 0.8, conduct: 0.3, steam: 0.95, covered: false, solid: true, sides: true, deep: false, wall: 120, maxF: 475, width: 11, flame: false, oven: true, magnetic: false, brittle: true, warm: 40, smoke: 0, care: 'Heat the cloche along with the oven, and never set it on a flame or a cold, wet surface.' },
  wok: { name: 'Wok', store: 0.4, conduct: 0.85, steam: 0.1, covered: false, solid: true, sides: true, deep: true, wall: 90, maxF: 600, width: 13, flame: true, oven: false, magnetic: true, brittle: false, warm: 3, smoke: 0 },
  steamer: { name: 'Bamboo steamer', store: 0.1, conduct: 0.2, steam: 0.9, covered: false, solid: true, sides: true, deep: false, wall: 60, maxF: 212, width: 10, flame: true, oven: false, magnetic: true, brittle: false, warm: 0, smoke: 0, steamer: true },
  grate: { name: 'Grill grate', store: .3, conduct: .6, steam: 0, covered: false, solid: false, sides: false, deep: false, wall: 0, maxF: 700, width: 18, flame: true, oven: false, magnetic: false, brittle: false, warm: 5, smoke: .3 },
  bare: { name: 'Straight on the coals', store: .6, conduct: .5, steam: 0, covered: false, solid: false, sides: false, deep: false, wall: 0, maxF: 700, width: 12, flame: true, oven: false, magnetic: false, brittle: false, warm: 0, smoke: .5, care: 'Use only clean hardwood coals. Never cook on briquettes with lighter fluid, or on treated wood.' },
} as const satisfies Record<string, Surface>;
export type SurfaceId = keyof typeof SURFACES;

export const source = (id: string | undefined): Source => SOURCES[id as SourceId] ?? SOURCES.home;
export const surface = (id: string | undefined): Surface => SURFACES[id as SurfaceId] ?? SURFACES.sheet;
/** How big a vessel is against the usual one. */
export const SIZES = { small: { name: 'Small', by: .75 }, regular: { name: 'Regular', by: 1 }, large: { name: 'Large', by: 1.35 } } as const;
export const sizeOf = (id: string | undefined) => (SIZES[id as keyof typeof SIZES] ?? SIZES.regular).by;
export const water = (altitudeFt: number) => 212 - altitudeFt * 0.0019; // Colorado State: 203°F at 5,000 ft
