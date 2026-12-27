import { describe, expect, it } from 'vitest';
import { bread } from '../src/index.ts';
import { dryMinutes } from '../src/dough.ts';
import { foods, sound, steps } from './help.ts';

describe('the five foods', () => {
  it.each(foods)('$l.name matches its source within 2 percent, and cooks as long', ({ l, s }) => {
    const g = bread.grams(s);
    for (const [id, want] of Object.entries(l.grams)) expect(Math.abs(g[`bread:${id}`]! / want - 1)).toBeLessThan(.02);
    const cook = dryMinutes(s) || s.amount['bread:boil']!;
    expect(cook).toBeGreaterThanOrEqual(l.cook[0]); expect(cook).toBeLessThanOrEqual(l.cook[1]);
    expect(bread.problem(s)).toBeNull();
    sound(s); steps(s);
  });
  it('keeps the foods in the order a baker would put them', () => {
    const m = Object.fromEntries(foods.map(f => [f.l.id, bread.measure(f.s)])) as Record<string, Record<string, number>>;
    const order = (t: string, ...ids: string[]) => ids.slice(1).forEach((id, i) => expect(m[ids[i]!]![t], `${t}: ${ids[i]} over ${id}`).toBeGreaterThan(m[id]![t]!));
    order('chewiness', 'bagels', 'focaccia', 'pancakes', 'shortcrust');
    order('airiness', 'focaccia', 'bagels', 'shortcrust');
    order('tenderness', 'pancakes', 'focaccia', 'bagels');
    order('crispness', 'shortcrust', 'bagels', 'pancakes', 'eggNoodles');
    order('silkiness', 'eggNoodles', 'focaccia', 'shortcrust');
    order('flakiness', 'shortcrust', 'focaccia');
    order('sweetness', 'pancakes', 'bagels', 'shortcrust');
  });
});

