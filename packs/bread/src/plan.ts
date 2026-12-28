import { copy, type PlanStep, type State } from '../../../packages/engine/src/index.ts';
import { a, dryMinutes, form, has, lidShare, isBatter, parts, rubbed } from './dough.ts';
import { FLOURS, INGREDIENTS } from './controls.ts';
import { sizeOf, source, surface } from './heat.ts';
import { loading, panfuls, rounds } from './room.ts';

const b = (id: string) => `bread:${id}`;
const SERVING_FLOUR = 75;
export const flourGrams = (s: State) => (s.scale.by === 'flour' ? s.scale.value : s.scale.value * SERVING_FLOUR);

export function grams(s: State): Record<string, number> {
  const p = parts(s), k = flourGrams(s) / 100, out: Record<string, number> = {};
  for (const id of INGREDIENTS) if (has(s, id)) out[b(id)] = p[id] * k;
  return out;
}
export function fromGrams(s: State, g: Record<string, number>): State {
  const n = copy(s), get = (id: string) => (has(s, id) ? g[b(id)] ?? 0 : 0);
  const added = FLOURS.reduce((t, id) => t + get(id), 0), flour = added + get('starter') / 2;
  for (const id of INGREDIENTS) if (has(s, id)) n.amount[b(id)] = get(id) / ((FLOURS as readonly string[]).includes(id) ? added : flour) * 100;
  n.scale = { by: 'flour', value: flour };
  return n;
}
export function grow(s: State, by: number): State {
  const n = copy(s);
  n.scale = { by: 'flour', value: flourGrams(s) * by };
  // One pan of dough gets deeper. Separate pieces just become more pieces.
  if (form(s) === 'slab') n.amount[b('thick')] = s.amount[b('thick')]! * by;
  return n;
}

/** Usable width in centimeters: the vessel, or the heat under or around it if that is narrower. */
export function vesselWidth(s: State): number {
  const src = source(s.pick['source']), top = surface(s.pick['surface']);
  return Math.min(src.width, src.plate ? src.width : top.width * sizeOf(s.pick['size'])) * 2.54;
}
/** Swapping the vessel keeps the dough: the same batch spreads thinner in a wider pan. */
export function repan(before: State, after: State): State {
  const n = copy(after);
  if (form(after) !== 'slab' || form(before) !== 'slab') return n;
  // Dough that didn't all fit uses up the new space first, and only then gets thinner.
  const by = (vesselWidth(before) / vesselWidth(after)) ** 2, extra = Math.max(1, panfuls(before) / loading(before).holds);
  n.amount[b('thick')] = a(before, 'thick') * (by < 1 ? Math.min(1, by * extra) : by);
  return n;
}
/** Whether lid on and lid off are two separate steps. */
export const splitLid = (s: State) => { const c = lidShare(s); return c > 0 && c < .97 && rounds(s) === 1; };
export function plan(s: State): PlanStep[] {
  const out: PlanStep[] = [], rub = rubbed(s), batter = isBatter(s), shape = form(s);
  const put = (id: string, minutes: number, wait: boolean, uses: string[] = [], sets: string[] = [], open = false) =>
    out.push({ id, minutes, wait, uses: uses.filter(x => has(s, x)).map(b), sets: sets.map(b), open });
  const liquids = ['water', 'milk'], last = ['topOil', 'seeds'];
  const mixer = has(s, 'mixer') ? .3 : 1;
  if (has(s, 'scald')) put('scald', 10, false, [], ['scald'], true);
  if (has(s, 'autolyse')) put('autolyse', a(s, 'autolyse'), true, [...FLOURS, ...liquids], ['autolyse'], true);
  const whipped = has(s, 'whip') && !rub ? ['egg', 'sugar'] : [];
  if (whipped.length) put('whip', a(s, 'whip') * (mixer < 1 ? .7 : 1), false, whipped, ['whip'], true);
  const rest = INGREDIENTS.filter(x => !last.includes(x) && !whipped.includes(x) && !(x === 'butter' && has(s, 'laminate') && !rub));
  if (rub) {
    const wet = [...liquids, 'egg', 'honey', 'acid', 'starter', 'oil'];
    put('rub', 7, false, rest.filter(x => !wet.includes(x)), [], true);
    put('bind', 2, false, wet, [], true);
  } else put('mix', 5, false, has(s, 'autolyse') ? rest.filter(x => !liquids.includes(x) && !(FLOURS as readonly string[]).includes(x)) : rest, [], true);
  if (has(s, 'knead')) put('knead', a(s, 'knead') * (mixer < 1 ? .7 : 1), false, [], ['knead'], true);
  if (has(s, 'rest')) put(rub ? 'chill' : 'rest', a(s, 'rest'), true, [], ['rest'], batter);
  if (has(s, 'fold')) put('fold', a(s, 'fold') * 15, true, [], ['fold']);
  if (has(s, 'rise')) put('rise', a(s, 'rise'), true, [], ['rise']);
  if (has(s, 'cold')) put('cold', a(s, 'cold') * 60, true, [], ['cold']);
  if (has(s, 'laminate')) put('laminate', a(s, 'laminate') * 27, false, rub ? [] : ['butter'], ['laminate']);
  if (!batter) put('shape', { strands: 14, sheet: 9, case: 9, slab: 3, ring: 11, round: 6, loaf: 4, long: 8, disc: 2 }[shape], false, shape === 'slab' ? ['topOil'] : [], ['thick']);
  if (has(s, 'proof')) put('proof', a(s, 'proof'), true, [], ['proof']);
  // Heating up runs alongside the last wait, so only the part that doesn't fit is added.
  const dry = dryMinutes(s) > 0, src = source(s.pick['source']), top = surface(s.pick['surface']);
  const warm = Math.max(dry && !has(s, 'fry') ? Math.max(src.warm, src.plate ? 0 : top.warm) : 0, has(s, 'boil') || has(s, 'steam') || has(s, 'fry') ? 12 : 0);
  const waits = out.filter(x => x.wait).slice(-1)[0]?.minutes ?? 0;
  put('heat', Math.max(0, warm - waits), true);
  if (warm && waits) out[out.length - 1]!.ahead = Math.min(warm, waits);
  if (has(s, 'boil')) put('boil', a(s, 'boil') + 2, false, [], batter ? ['boil', 'thick'] : ['boil', 'bath']);
  if (has(s, 'steam')) put('steam', a(s, 'steam'), true, [], ['steam']);
  if (last.some(x => has(s, x))) put('top', 2, false, shape === 'slab' && !batter ? ['seeds'] : last);
  // Under the lid, then without it. In batches the two take turns, so they stay one step.
  const cover = lidShare(s), split = splitLid(s);
  if (split) put('covered', dryMinutes(s) * cover, true, [], ['lid']);
  if (dry) put('cook', dryMinutes(s) * rounds(s) * (split ? 1 - cover : 1), has(s, 'bake'), [], ['bake', 'griddle', 'fry', 'dark', ...(split ? [] : ['lid']), ...(batter ? ['thick'] : [])]);
  // Thin things need no cooling, thick ones ten minutes, and it grows evenly in between.
  const cool = Math.min(10, (a(s, 'thick') - 8) / 1.2);
  if (has(s, 'bake') && cool > 0) put('cool', cool, true);
  return out;
}
export const minutes = (s: State) => plan(s).reduce((t, p) => t + p.minutes, 0);
