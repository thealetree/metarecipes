import { aim } from '../../../packages/engine/src/index.ts';
import type { Id, Pack, State } from '../../../packages/engine/src/index.ts';
import { known, type Landmark } from './landmarks.ts';

/** How someone wants it to turn out. Only what they asked for counts; everything else is free. */
export type Vibe = { feel: Readonly<Record<Id, number>>; /** The longest it may take, in minutes. */ minutes: number | null };
export type Match = { l: Landmark; state: State; /** Typical points away from what was asked. */ miss: number };

/** How far a food is from what was asked. One bad miss costs more than several small ones. */
export function missBy(feel: Record<Id, number>, minutes: number, v: Vibe): number {
  const off = Object.entries(v.feel).map(([k, x]) => feel[k]! - x);
  if (v.minutes !== null) off.push(30 * Math.max(0, Math.log(minutes / v.minutes)));
  return off.length ? Math.sqrt(off.reduce((t, x) => t + x * x, 0) / off.length) : 0;
}
/** Every food, nearest to the vibe first. The same knobs always give the same order. */
export function matches(pack: Pack, v: Vibe, foods: ReadonlyMap<Id, State> | null = null): Match[] {
  return known(pack).flatMap(({ l, s, m }) => {
    const own = foods ? foods.get(l.id) : s;
    return own ? [{ l, state: own, miss: missBy(own === s ? m : pack.measure(own), pack.minutes(own), v) }] : [];
  }).sort((a, b) => a.miss - b.miss);
}
/** That food, adjusted toward the vibe as far as it goes while still being a recipe that works. */
export function tune(pack: Pack, m: Match, v: Vibe): State {
  const base = v.minutes === null ? m.state : { ...m.state, timeCeiling: Math.max(v.minutes, 1) };
  const best = aim(pack, base, v.feel), ok = !pack.problem(best) && missBy(pack.measure(best), pack.minutes(best), v) <= m.miss, s = ok ? best : m.state;
  // A ceiling below what the recipe really takes would only tell the main screen it's broken.
  return v.minutes === null ? s : { ...s, timeCeiling: Math.max(v.minutes, pack.minutes(s)) };
}
/** The recipe that comes closest. A runner-up that adjusts better can win. The rest of the list is what else is near. */
export function vibe(pack: Pack, v: Vibe, foods: ReadonlyMap<Id, State> | null = null): { best: Match; others: Match[] } | null {
  const all = matches(pack, v, foods);
  let best: Match | null = null;
  for (const m of all.slice(0, 4)) {
    const state = tune(pack, m, v), miss = missBy(pack.measure(state), pack.minutes(state), v);
    if (!best || miss < best.miss - 1) best = { l: m.l, state, miss };
    if (best.miss < 3) break;
  }
  return best && { best, others: all.filter(m => m.l !== best.l).slice(0, 3) };
}
