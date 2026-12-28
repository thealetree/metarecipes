import { expect } from 'vitest';
import { applyFix, type State } from '../../../packages/engine/src/index.ts';
import { bread, build, LANDMARKS, write } from '../src/index.ts';

export const foods = LANDMARKS.map(l => ({ l, s: build(bread, l) }));
export const food = (id: string) => foods.find(x => x.l.id === id)!.s;
/** Every nth food, so slow checks can run side by side in separate files. */
export const part = (n: number, of: number) => foods.filter((_, i) => i % of === n);
export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Follow the offered fixes until the recipe works. Fails if they go in circles. */
export function mend(s: State) {
  const seen: string[] = [];
  for (let i = 0; i < 14; i++) {
    const p = bread.problem(s);
    if (!p) return s;
    expect(p.text).toMatch(/^[A-Z].*\.$/);
    expect(p.fixText.length).toBeGreaterThan(3);
    seen.push(p.text);
    s = applyFix(bread, s, p.fix).state;
  }
  throw new Error('Fixes never settle: ' + seen.slice(-4).join(' / '));
}
export function sound(s: State) {
  for (const v of [...Object.values(bread.measure(s)), bread.minutes(s), ...Object.values(bread.grams(s))]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); }
  for (const v of Object.values(bread.measure(s))) expect(v).toBeLessThanOrEqual(100);
  for (const c of bread.controls) { expect(s.amount[c.id]).toBeGreaterThanOrEqual(c.min - 1e-9); expect(s.amount[c.id]).toBeLessThanOrEqual(c.max + 1e-9); }
}
export function steps(s: State) {
  const w = write(s), at = (id: string) => w.findIndex(x => x.id === id);
  expect(w.reduce((t, x) => t + x.minutes, 0)).toBeCloseTo(bread.minutes(s), 6);
  // Every ingredient that is on goes in exactly once, at its full weight.
  const used = w.flatMap(x => x.uses.map(u => u.id)).sort();
  expect(used).toEqual(Object.keys(bread.grams(s)).sort());
  for (const x of w) { expect(x.text).not.toMatch(/undefined|NaN|\s\s|\.\./); expect(x.cue.length).toBeGreaterThan(3); }
  if (at('proof') >= 0 && at('rise') >= 0) expect(at('rise')).toBeLessThan(at('proof'));
  expect(Math.max(at('boil'), at('steam'), at('cook'))).toBeGreaterThan(at('heat'));
  if (at('boil') >= 0 && at('cook') >= 0) expect(at('boil')).toBeLessThan(at('cook'));
  return w;
}

