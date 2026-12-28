import { describe, expect, it } from 'vitest';
import { copy, settle } from '../../../packages/engine/src/index.ts';
import { PANTRY } from '../../../packages/pantry/src/index.ts';
import { bread } from '../src/index.ts';
import { hydration } from '../src/dough.ts';
import { foods, mend, rng, sound, steps } from './help.ts';

describe('any mix at all', () => {
  it('ten thousand random recipes are makeable, or refused with a fix that works', () => {
    const r = rng(20261227), refused = new Map<string, number>();
    for (let i = 0; i < 10000; i++) {
      const s = copy(foods[i % foods.length]!.s);
      for (const c of bread.controls) { if (c.toggle && r() < .35) s.on[c.id] = r() < .5; if (r() < .6) s.amount[c.id] = c.min + r() ** 2 * (c.max - c.min); }
      if (!bread.shares[0]!.some(id => s.on[id])) s.on['bread:plainFlour'] = true;
      for (const k in bread.picks) if (r() < .5) s.pick[k] = bread.picks[k]![Math.floor(r() * bread.picks[k]!.length)]!;
      const start = settle(bread, s).state, p = bread.problem(start);
      if (p) refused.set(p.text.replace(/^.*?: /, ''), (refused.get(p.text.replace(/^.*?: /, '')) ?? 0) + 1);
      const ok = mend(start);
      sound(ok); steps(ok);
      const parts = bread.grams(ok), sum = Object.values(parts).reduce((t, g) => t + g, 0), flour = ok.scale.value;
      const wet = Object.entries(parts).reduce((t, [id, g]) => t + g * PANTRY[id.slice(6) as keyof typeof PANTRY].water, 0);
      expect(wet / flour * 100).toBeCloseTo(hydration(ok), 6);
      expect(bread.shares[0]!.reduce((t, id) => t + (ok.on[id] ? ok.amount[id]! : 0), 0)).toBeCloseTo(100, 4);
      expect(sum).toBeGreaterThan(flour);
    }
    expect(refused.size).toBeGreaterThan(10);
  }, 120000);
});

