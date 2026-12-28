import { applyFix, copy, isOn, settle } from './state.ts';
import type { Pack, State } from './types.ts';

/**
 * A recipe part of the way from one food to another, where 0 is the first and 1 the second.
 * Ingredients fade in and out. Shapes, tools and techniques can't be halfway, so they change over in the middle.
 */
export function blend(pack: Pack, from: State, to: State, t: number): State {
  if (t <= 0) return copy(from);
  if (t >= 1) return copy(to);
  const near = t < .5 ? from : to, s = copy(near), foods = new Set([...Object.keys(pack.grams(from)), ...Object.keys(pack.grams(to))]);
  const mix = (a: number, b: number, log = false) => log && a > 0 && b > 0 ? a * (b / a) ** t : a + (b - a) * t;
  for (const { id, min, log } of pack.controls) {
    const a = isOn(from, id), b = isOn(to, id), x = from.amount[id]!, y = to.amount[id]!;
    if (a && b) s.amount[id] = mix(x, y, log);
    else if ((a || b) && foods.has(id)) {
      const v = a ? x * (1 - t) : y * t;
      s.on[id] = v >= min; s.amount[id] = Math.max(min, v);
    }
  }
  s.scale = from.scale.by === to.scale.by ? { by: from.scale.by, value: mix(from.scale.value, to.scale.value) } : { ...near.scale };
  s.locks = [];
  s.timeCeiling = Math.max(from.timeCeiling, to.timeCeiling);
  let out = settle(pack, s).state;
  // In between, a method may not suit the dough yet. Take the smallest fix each time until it works.
  for (let i = 0; i < 14; i++) { const p = pack.problem(out); if (!p) return out; out = applyFix(pack, out, p.fix).state; }
  return copy(near);
}
