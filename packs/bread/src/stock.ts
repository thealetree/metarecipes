import { control, copy, isOn, restore, settle, toggle, type Id, type Pack, type State } from '../../../packages/engine/src/index.ts';
import { INGREDIENTS } from './controls.ts';
import { relid } from './crust.ts';
import { SOURCES, source, SURFACES } from './heat.ts';
import { known, nearest } from './landmarks.ts';
import { repan } from './plan.ts';
import { loaded } from './room.ts';

const b = (id: string) => `bread:${id}`;
/** What someone has: ingredients by control id, heat as `heat:…` and vessels as `pan:…`. */
export type Stock = ReadonlySet<Id>;
/** Water comes from the tap, and oil is oil wherever it goes. */
const FREE = new Set<string>(['water']), SAME: Record<string, string> = { topOil: 'oil' };
export const FOODSTUFF: Id[] = INGREDIENTS.filter(x => !FREE.has(x) && !SAME[x]).map(b);
export const HEATS: Id[] = Object.keys(SOURCES).map(x => `heat:${x}`);
/** Cooking straight on the coals takes no pan. */
export const PANS: Id[] = Object.keys(SURFACES).filter(x => x !== 'bare').map(x => `pan:${x}`);
/** A plain kitchen to begin from. */
export const BASICS: Id[] = [...['plainFlour', 'milk', 'egg', 'butter', 'oil', 'sugar', 'salt'].map(b), 'heat:home', 'heat:gas', 'pan:sheet', 'pan:metalPan', 'pan:castIron', 'pan:pot'];
export const stockName = (pack: Pack, id: Id): string => { const [k, x] = id.split(':') as [string, string]; return k === 'heat' ? SOURCES[x as keyof typeof SOURCES].name : k === 'pan' ? SURFACES[x as keyof typeof SURFACES].name : control(pack, id).name; };

const cooks = (s: State, ...ids: string[]) => ids.some(x => isOn(s, b(x)));
/** Everything a recipe takes, ingredients first. */
export function takes(s: State): Id[] {
  const out = new Set<Id>(INGREDIENTS.filter(x => isOn(s, b(x)) && !FREE.has(x)).map(x => b(SAME[x] ?? x)));
  if (cooks(s, 'bake', 'griddle')) { out.add(`heat:${s.pick['source']}`); if (!source(s.pick['source']).plate && s.pick['surface'] !== 'bare') out.add(`pan:${s.pick['surface']}`); }
  if (cooks(s, 'boil', 'steam', 'fry')) { if (s.pick['burner'] !== 'none') out.add(`heat:${s.pick['burner']}`); if (s.pick['pot'] !== 'bare') out.add(`pan:${s.pick['pot']}`); }
  return [...out];
}
export const lacks = (s: State, stock: Stock): Id[] => takes(s).filter(id => !stock.has(id));

/** What can stand in, best first, and how much of it for each gram. An empty list means it can simply be left out. */
const INSTEAD: Record<string, [string, number][]> = {
  breadFlour: [['plainFlour', 1], ['spelt', 1], ['wholeWheat', 1]], plainFlour: [['breadFlour', 1], ['cakeFlour', 1], ['spelt', 1], ['wholeWheat', 1]], cakeFlour: [['plainFlour', 1], ['breadFlour', 1]],
  wholeWheat: [['spelt', 1], ['rye', 1], ['plainFlour', 1], ['breadFlour', 1]], spelt: [['wholeWheat', 1], ['breadFlour', 1], ['plainFlour', 1]], rye: [['wholeWheat', 1], ['spelt', 1], ['breadFlour', 1], ['plainFlour', 1]], semolina: [['breadFlour', 1], ['plainFlour', 1]],
  milk: [['water', .88]], egg: [['water', .75]], butter: [['oil', .82]], oil: [['butter', 1.2]], sugar: [['honey', 1.2]], honey: [['sugar', .82]], malt: [['honey', 1], ['sugar', .8]], yeast: [['starter', 0]], starter: [['yeast', 0]], salt: [], seeds: [], herbs: [], acid: [], powder: [], soda: [],
};
const DROP = new Set(['salt', 'seeds', 'herbs', 'malt', 'topOil']);
export type Swap = { from: Id; to: Id | null };
export type Made = { state: State; swaps: Swap[] };

function trade(pack: Pack, s: State, x: string, stock: Stock): { state: State; to: Id | null }[] {
  const id = b(x), out: { state: State; to: Id | null }[] = [];
  // Layers and rubbed-in butter depend on it being solid, and only egg can be whipped.
  if (s.locks.includes(id) || x === 'butter' && cooks(s, 'laminate', 'rub') || x === 'egg' && cooks(s, 'whip')) return out;
  for (const [y, per] of INSTEAD[x] ?? []) {
    const to = b(y); if (!FREE.has(y) && !stock.has(to) || s.locks.includes(to)) continue;
    if (!per) { const n = isOn(s, to) ? s : toggle(pack, s, to, true).state; out.push({ state: toggle(pack, n, id, false).state, to }); continue; }
    const n = copy(s); n.amount[to] = (isOn(s, to) ? s.amount[to]! : 0) + s.amount[id]! * per; n.on[to] = true; n.on[id] = false;
    out.push({ state: settle(pack, n).state, to });
  }
  if (DROP.has(x)) out.push({ state: toggle(pack, s, id, false).state, to: null });
  return out;
}
const apart = (a: Record<Id, number>, c: Record<Id, number>) => Object.keys(a).reduce((t, k) => t + (a[k]! - c[k]!) ** 2, 0);
/** Same food, other heat or another vessel: whichever changes it least. `quick` takes the first that works. */
function rekit(pack: Pack, s: State, stock: Stock, quick: boolean, same: (x: State) => boolean): State | null {
  const want = pack.measure(s), own = (kind: string, now: Id) => { const ids = [...stock].filter(x => x.startsWith(kind)).map(x => x.slice(kind.length)); return ids.includes(now) ? [now, ...ids.filter(x => x !== now)] : ids; };
  let at = s;
  for (const [heat, pan, dry] of [['source', 'surface', true], ['burner', 'pot', false]] as const) {
    if (dry ? !cooks(at, 'bake', 'griddle') : !cooks(at, 'boil', 'steam', 'fry')) continue;
    if (!lacks(at, stock).some(id => id === `heat:${at.pick[heat]}` || id === `pan:${at.pick[pan]}`)) continue;
    let best: State | null = null, off = Infinity;
    search: for (const h of own('heat:', at.pick[heat]!)) for (const p of own('pan:', at.pick[pan]!)) {
      const n = copy(at); n.pick[heat] = h; n.pick[pan] = p;
      if (!dry && source(h).plate) continue;
      const t = settle(pack, dry ? relid(at, repan(at, n)) : n).state; if (pack.problem(t) || !same(t)) continue;
      const u = dry ? loaded(t) : t, d = apart(want, pack.measure(u)) + Math.abs(pack.minutes(u) - pack.minutes(at));
      if (d < off) { off = d; best = u; }
      if (quick) break search;
      if (source(h).plate) break;
    }
    if (!best) return null;
    at = best;
  }
  return at;
}

/**
 * The same food from what is in the kitchen, as near as it gets. Null when something in it has no stand-in.
 * Nothing here is applied by itself: whoever calls it says what was swapped.
 */
export function within(pack: Pack, base: State, stock: Stock, quick = false): Made | null {
  if (!lacks(base, stock).length) return { state: base, swaps: [] };
  if (pack.problem(base)) return null;
  const food = nearest(pack, base)[0]!.l, same = (x: State) => nearest(pack, x)[0]!.l === food, swaps: Swap[] = [];
  let s = base;
  for (const x of INGREDIENTS) {
    if (!isOn(s, b(x)) || FREE.has(x) || stock.has(b(SAME[x] ?? x))) continue;
    const t = trade(pack, s, x, stock).find(t => !pack.problem(t.state) && same(t.state));
    if (!t) return null;
    s = t.state; if (x !== 'topOil' || !swaps.some(w => w.from === b('oil'))) swaps.push({ from: b(SAME[x] ?? x), to: t.to });
  }
  const kit = rekit(pack, s, stock, quick, same); if (!kit) return null;
  if (kit !== s) for (const [k, kind] of [['source', 'heat'], ['surface', 'pan'], ['burner', 'heat'], ['pot', 'pan']] as const) { const was = `${kind}:${s.pick[k]}`, now = `${kind}:${kit.pick[k]}`; if (was !== now && !stock.has(was) && takes(s).includes(was) && !swaps.some(w => w.from === was)) swaps.push({ from: was, to: takes(kit).includes(now) ? now : null }); }
  s = kit; s = { ...s, timeCeiling: Math.max(s.timeCeiling, pack.minutes(s)) };
  if (!quick && swaps.some(w => w.from.startsWith('bread:'))) {
    // Bring the feel back with what is there: a little more water for whole wheat, a shorter bake for honey.
    const t = restore(pack, s, pack.measure(base), new Set(pack.controls.filter(c => c.solve).map(c => c.id)));
    if (!pack.problem(t) && same(t) && apart(pack.measure(base), pack.measure(t)) < apart(pack.measure(base), pack.measure(s))) s = t;
  }
  return lacks(s, stock).length ? null : { state: s, swaps };
}

export type Reach = { can: Map<Id, State>; /** One thing to get, and the foods it would open, most first. */ next: { id: Id; opens: Id[] }[] };
/** Every food that can be made from this kitchen, and the single missing thing that would help most. */
export function reach(pack: Pack, stock: Stock): Reach {
  const can = new Map<Id, State>(), opens = new Map<Id, Id[]>();
  for (const { l, s } of known(pack)) {
    const m = within(pack, s, stock, true);
    if (m) { can.set(l.id, m.state); continue; }
    for (const id of lacks(s, stock)) if (within(pack, s, new Set([...stock, id]), true)) opens.set(id, [...opens.get(id) ?? [], l.id]);
  }
  return { can, next: [...opens].map(([id, x]) => ({ id, opens: x })).sort((x, y) => y.opens.length - x.opens.length) };
}
/** What keeps a food out of reach, leaving out anything that has a stand-in. */
export function wants(pack: Pack, s: State, stock: Stock): Id[] {
  const all = lacks(s, stock), real = all.filter(id => !within(pack, s, new Set([...stock, ...all.filter(x => x !== id)]), true));
  return real.length ? real : all;
}
