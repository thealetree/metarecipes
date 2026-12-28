import { describe, expect, it } from 'vitest';
import { bread, known, matches, missBy, vibe, type Vibe } from '../src/index.ts';

const KEYS = ['chewiness', 'crispness', 'airiness', 'flakiness', 'sweetness', 'tanginess', 'richness', 'thickness'];
const v = (feel: Record<string, number>, minutes: number | null = null): Vibe => ({ feel, minutes });
describe('choosing by feel', () => {
  it('lands on foods anyone would expect', () => {
    for (const [w, ok] of [[v({ flakiness: 85 }), ['croissants']], [v({ airiness: 90, sweetness: 95 }), ['sponge']], [v({ chewiness: 80, crispness: 72 }), ['sourdough', 'pizza', 'bagels', 'baguette']], [v({ crispness: 85, thickness: 20 }), ['crackers']]] as const)
      expect(ok).toContain(vibe(bread, w)!.best.l.id);
  });
  it('finds a food again from its own knobs', () => {
    for (const f of known(bread)) expect(matches(bread, v(Object.fromEntries(KEYS.map(k => [k, f.m[k]!]))))[0]!.l).toBe(f.l);
  });
  it.each([11, 12, 13])('always gives a recipe that works, never further off than the food it began from (%i)', seed => {
    let r = seed; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 50; i++) {
      const w = v(Object.fromEntries(KEYS.filter(() => rnd() < .35).map(k => [k, rnd() * 100])), rnd() < .3 ? 30 * 2 ** (rnd() * 5) : null), x = vibe(bread, w)!.best;
      expect(bread.problem(x.state)).toBeNull(); expect(missBy(bread.measure(x.state), bread.minutes(x.state), w)).toBeLessThanOrEqual(matches(bread, w)[0]!.miss + 1.01);
      expect(bread.minutes(x.state)).toBeLessThanOrEqual(x.state.timeCeiling + 1);
    }
  }, 20_000);
  it('keeps to the foods it is given', () => {
    const few = new Map(known(bread).filter(f => ['roti', 'crepes'].includes(f.l.id)).map(f => [f.l.id, f.s]));
    expect(['roti', 'crepes']).toContain(vibe(bread, v({ flakiness: 90 }), few)!.best.l.id); expect(vibe(bread, v({}), new Map())).toBeNull();
  });
});
