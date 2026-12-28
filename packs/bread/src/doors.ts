import { applyFix, blend, copy, hold, settle, toggle, type Id, type Pack, type Pin, type State } from '../../../packages/engine/src/index.ts';
import { source } from './heat.ts';
import { known, nearest, type Landmark } from './landmarks.ts';

const b = (id: string) => `bread:${id}`;
const COOKING = ['boil', 'steam', 'bake', 'griddle', 'fry'];
export const WAYS = { boil: 'Boiled', steam: 'Steamed', bake: 'Baked', griddle: 'On a griddle or pan', fry: 'Deep-fried', boilBake: 'Boiled, then baked' } as const;
export type Way = keyof typeof WAYS;
const using = (w: Way) => (w === 'boilBake' ? ['boil', 'bake'] : [w]);
export function wayOf(s: State): Way | null {
  const on = COOKING.filter(x => s.on[b(x)]);
  return (Object.keys(WAYS) as Way[]).find(w => using(w).join() === on.join()) ?? null;
}

/** Take each smallest fix until the recipe can be made. */
function mended(pack: Pack, s: State): State | null {
  for (let i = 0; i < 14; i++) { const p = pack.problem(s); if (!p) return s; s = applyFix(pack, s, p.fix).state; }
  return null;
}
/** Partway to a known food, keeping whatever is locked. Null when a lock stands in the way. */
function toward(pack: Pack, from: State, to: State, t: number): State | null {
  const s = blend(pack, from, to, t);
  if (from.locks.length) {
    if (from.locks.some(id => !s.on[id])) return null;
    for (const id of from.locks) s.amount[id] = from.amount[id]!;
    s.locks = [...from.locks];
  }
  const out = settle(pack, s).state;
  return pack.problem(out) ? null : out;
}
const PARTWAY = [.5, .6, .7, .8, .9, 1];

/** Cook it another way, changing whatever else has to change for that to work. */
export function cookBy(pack: Pack, s: State, way: Way, heat?: Id): State {
  const n = copy(s), want = using(way);
  for (const x of COOKING) n.on[b(x)] = want.includes(x);
  if (way !== 'boilBake') n.on[b('bath')] = false;
  const src = source(heat ?? n.pick['source']);
  if (want.includes('bake')) { n.pick['source'] = src.enclosed ? heat ?? n.pick['source']! : 'home'; if (n.pick['form'] === 'strands') n.pick['form'] = 'sheet'; if (!src.enclosed || !s.on[b('bake')]) n.pick['surface'] = 'sheet'; }
  if (way === 'griddle') { if (heat && !src.enclosed) n.pick['source'] = heat; else if (src.enclosed) n.pick['source'] = 'gas'; n.pick['surface'] = 'castIron'; }
  // Heat from below or hot oil can't reach the middle of anything tall.
  if (way === 'griddle' || way === 'fry') { if (['round', 'long', 'loaf'].includes(n.pick['form']!)) n.pick['form'] = 'disc'; n.amount[b('thick')] = Math.min(n.amount[b('thick')]!, 25); }
  if (way === 'steam') n.pick['pot'] = 'steamer'; else if (want.includes('boil') || way === 'fry') n.pick['pot'] = 'pot';
  const out = mended(pack, settle(pack, n).state);
  if (out && wayOf(out) === way) return out;
  // This dough can't be cooked that way as it is, so lean toward the closest food that can.
  for (const x of nearest(pack, s)) { const to = known(pack).find(k => k.l === x.l)!.s; if (wayOf(to) !== way) continue;
    for (const t of PARTWAY) { const y = toward(pack, s, to, t); if (y && wayOf(y) === way) return y; } }
  return s;
}

/** Things that can go into, or come out of, a dough without making it another kind of food. */
const EXTRAS = ['sugar', 'honey', 'butter', 'oil', 'egg', 'milk', 'acid', 'malt', 'seeds', 'herbs', 'wholeWheat', 'rye', 'spelt', 'scald', 'cold'], RISERS = ['yeast', 'starter', 'powder'];
/** What lies past a knob's limit. `food` is set when it becomes something else. */
export type Door = { trait: Id; dir: 1 | -1; state: State; value: number; food: Id | null; extra: { id: Id; on: boolean } | null };

/** Only what is in the pantry: which recipes it allows, and each food as it would be made from it. */
export type Kitchen = { ok: (s: State) => boolean; foods: ReadonlyMap<Id, State> };

/**
 * The smallest real change that lets a knob go further: one thing in or out, or the closest food that has more of it.
 * Nothing is applied here. The person sees what would change, and pushes on or not.
 */
export function doorway(pack: Pack, base: State, trait: Id, dir: 1 | -1, pin: Pin | null = null, kitchen: Kitchen | null = null): Door | null {
  const m = pack.measure(base), here = m[trait]!, near = nearest(pack, base), now = near[0]!.l, mins = pack.minutes(base), other = pin && pin.trait !== trait ? pin : null;
  if ((dir > 0 ? 100 - here : here) < 1.5) return null;
  const keys = Object.keys(m).filter(k => k !== trait && !['effort', 'forgiveness', 'keeping', 'smokiness'].includes(k));
  const cost = (n: Record<Id, number>, minutes: number) => Math.sqrt(keys.reduce((t, k) => t + (n[k]! - m[k]!) ** 2, 0) / keys.length) + 1.5 * Math.max(0, Math.log2(minutes / mins))
    + (other ? .4 * Math.abs(n[other.trait]! - other.value) : 0) - .3 * Math.min(60, (n[trait]! - here) * dir);
  const found: { cost: number; go: () => Door | null }[] = [], keep = (s: State) => (other ? hold(pack, s, other) : s);
  const bready = ['slab', 'ring', 'round', 'loaf', 'long', 'disc'].includes(base.pick['form']!) && !base.on[b('rub')];
  for (const x of [...EXTRAS, ...(bready ? RISERS : [])]) {
    const id = b(x), on = !base.on[id];
    // A dough rises one way: nobody puts baking powder in a sourdough.
    if (base.locks.includes(id) || on && (x === 'powder' ? base.on[b('yeast')] || base.on[b('starter')] : x === 'yeast' && base.on[b('powder')])) continue;
    const t = mended(pack, toggle(pack, base, id, on).state);
    // Only a small step: the same shape, cooked the same way.
    if (!t || t.on[id] !== on || t.pick['form'] !== base.pick['form'] || wayOf(t) !== wayOf(base) || t.locks.length !== base.locks.length || kitchen && !kitchen.ok(t)) continue;
    const s = keep(t), n = pack.measure(s);
    if ((n[trait]! - here) * dir < 4) continue;
    found.push({ cost: cost(n, pack.minutes(s)) + 1.5, go: () => { const l = nearest(pack, s)[0]!.l; return { trait, dir, state: s, value: n[trait]!, food: l === now ? null : l.id, extra: { id, on } }; } });
  }
  // The same dough, cooked another way, when that makes it another food: noodle dough in the oven is crackers.
  // Of the ways that help, offer the one that helps most.
  if (!base.locks.length) {
    const flat = (x: State) => (x.pick['form'] === 'strands' ? 'sheet' : x.pick['form']);
    const ways = (['bake', 'griddle', 'steam', 'boil'] as Way[]).filter(w => w !== wayOf(base)).map(w => { const s = keep(cookBy(pack, base, w)), n = pack.measure(s); return { s, n, l: nearest(pack, s)[0]!.l, gain: (n[trait]! - here) * dir }; }).filter(x => x.l !== now && x.gain >= 6 && (!kitchen || kitchen.ok(x.s))).sort((x, y) => y.gain - x.gain);
    const w = ways[0];
    if (w) found.push({ cost: cost(w.n, pack.minutes(w.s)) + 2 + (flat(w.s) === flat(base) ? 0 : 8), go: () => ({ trait, dir, state: w.s, value: w.n[trait]!, food: w.l.id, extra: null }) });
  }
  for (const { l, typical, distance } of near) {
    if (l === now || (typical[trait]! - here) * dir < 6) continue;
    const to = kitchen ? kitchen.foods.get(l.id) : known(pack).find(k => k.l === l)!.s; if (!to) continue;
    const apart = distance - Math.sqrt(Object.keys(m).filter(k => keys.includes(k) || k === trait).reduce((t, k) => t + (m[k]! - typical[k]!) ** 2, 0) / (keys.length + 1));
    // Fewer things in, out or done differently is a smaller step.
    const swaps = pack.controls.filter(c => base.on[c.id] !== to.on[c.id]).length;
    found.push({ cost: cost(typical, pack.minutes(to)) + apart + swaps, go: () => {
      for (const t of PARTWAY) {
        const y = toward(pack, base, to, t); if (!y) continue;
        const s = keep(y), v = pack.measure(s)[trait]!;
        if ((v - here) * dir > 2 && !pack.problem(s) && nearest(pack, s)[0]!.l === l && (!kitchen || kitchen.ok(s))) return { trait, dir, state: s, value: v, food: l.id, extra: null };
      }
      return null;
    } });
  }
  found.sort((x, y) => x.cost - y.cost);
  for (const f of found.slice(0, 10)) { const d = f.go(); if (d) return d; }
  return null;
}
export const foodNamed = (pack: Pack, id: Id): Landmark => known(pack).find(k => k.l.id === id)!.l;
