import { expect, it } from 'vitest';
import { copy, settle } from '../../../packages/engine/src/index.ts';
import { bread, repan, SURFACES } from '../src/index.ts';
import { food } from './help.ts';
const using = (id: string, pick: Record<string, string>) => { const s = food(id), t = copy(s); Object.assign(t.pick, pick); return settle(bread, repan(s, t)).state; };

it('a bigger pan spreads the same dough thinner, and it bakes sooner', () => {
  const s = food('focaccia'), big = using('focaccia', { size: 'large' });
  expect(big.amount['bread:thick']!).toBeLessThan(s.amount['bread:thick']!); expect(bread.grams(big)).toEqual(bread.grams(s));
  expect(bread.minutes(big)).toBeLessThan(bread.minutes(s));
});
it('the vessel changes how it turns out', () => {
  const crisp = (surface: string) => bread.measure(using('sourdough', { surface }))['crispness']!;
  expect(crisp('steel')).toBeGreaterThan(crisp('sheet') + 1);
  const air = (surface: string) => bread.measure(using('sourdough', { surface }))['airiness']!;
  expect(air('cloche')).toBeGreaterThan(air('sheet') + 1);
});
it('refuses vessels that can’t do the job, and names one that can', () => {
  expect(bread.problem(using('sandwichLoaf', { surface: 'sheet' }))?.fix.pick?.['surface']).toBe('loafPan');
  expect(bread.problem(using('bagels', { pot: 'steamer' }))?.fix.pick?.['pot']).toBe('pot');
  expect(bread.problem(using('steamedBuns', { pot: 'steamer' }))).toBeNull();
  expect(bread.problem(using('pancakes', { source: 'induction', surface: 'nonstick' }))?.text).toMatch(/induction/);
  expect(Object.keys(SURFACES).length).toBeGreaterThanOrEqual(22);
});
