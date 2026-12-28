import { describe, expect, it } from 'vitest';
import { bread, nearest, typical } from '../src/index.ts';
import { dryMinutes } from '../src/dough.ts';
import { foods, sound, steps } from './help.ts';

describe('every food', () => {
  it.each(foods)('$l.name sits where real recipes do, and cooks as long', ({ l, s }) => {
    // Within the middle half of what cooks use, with a little room, wherever enough recipes were read.
    const { range, recipes } = typical(l), inside = (id: string) => s.amount[`bread:${id}`]! + (id === 'oil' && s.on['bread:topOil'] ? s.amount['bread:topOil']! : 0);
    // Fewer than six recipes is too few to judge a spread by.
    expect(recipes).toBeGreaterThan(0);
    for (const [id, [lo, hi]] of Object.entries(range)) if (l.amount[id] && recipes >= 6) {
      expect(inside(id), `${id} at least ${lo}`).toBeGreaterThanOrEqual(lo * .7 - .5); expect(inside(id), `${id} at most ${hi}`).toBeLessThanOrEqual(hi * 1.3 + .5);
    }
    const cook = dryMinutes(s) || (s.on['bread:boil'] ? s.amount['bread:boil']! : s.amount['bread:steam']!);
    expect(cook).toBeGreaterThanOrEqual(l.cook[0]); expect(cook).toBeLessThanOrEqual(l.cook[1]);
    expect(bread.problem(s)).toBeNull();
    sound(s); steps(s);
  });
  it.each(foods)('$l.name is recognized as itself', ({ l, s }) => { expect(nearest(bread, s)[0]!.l.id).toBe(l.id); });
  it('keeps the foods in the order a baker would put them', () => {
    const m = Object.fromEntries(foods.map(f => [f.l.id, bread.measure(f.s)])) as Record<string, Record<string, number>>;
    const order = (t: string, ...ids: string[]) => ids.slice(1).forEach((id, i) => expect(m[ids[i]!]![t], `${t}: ${ids[i]} over ${id}`).toBeGreaterThan(m[id]![t]!));
    order('chewiness', 'bagels', 'focaccia', 'pancakes', 'shortcrust');
    order('airiness', 'focaccia', 'bagels', 'shortcrust');
    order('tenderness', 'pancakes', 'focaccia', 'bagels');
    order('crispness', 'shortcrust', 'bagels', 'pancakes', 'eggNoodles');
    order('silkiness', 'eggNoodles', 'focaccia', 'shortcrust');
    order('flakiness', 'shortcrust', 'focaccia');
    order('sweetness', 'sponge', 'pancakes', 'sandwichLoaf', 'baguette');
    order('crispness', 'crackers', 'baguette', 'sandwichLoaf', 'steamedBuns');
    order('moistness', 'butterCake', 'baguette', 'crackers');
    order('flakiness', 'croissants', 'biscuits', 'sandwichLoaf');
    order('richness', 'brioche', 'sandwichLoaf', 'baguette');
    order('airiness', 'ciabatta', 'bagels', 'crepes');
    order('tanginess', 'sourdough', 'baguette');
  });
});

