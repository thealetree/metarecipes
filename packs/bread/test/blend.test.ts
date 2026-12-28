import { expect, it } from 'vitest';
import { blend } from '../../../packages/engine/src/index.ts';
import { bread, nearest } from '../src/index.ts';
import { foods, sound, steps } from './help.ts';

it.each(foods)('$l.name blends into every other food, and always works', ({ l, s }) => {
  for (const o of foods) if (o.l.id !== l.id) for (const t of [.05, .25, .45, .55, .75, .95]) {
    const x = blend(bread, s, o.s, t);
    expect(bread.problem(x), `${l.name} to ${o.l.name} at ${t}`).toBeNull();
    sound(x); steps(x);
  }
});
it('starts and ends on the real recipes', () => {
  const [a, b] = [foods[0]!.s, foods[20]!.s];
  expect(blend(bread, a, b, 0)).toEqual(a); expect(blend(bread, a, b, 1)).toEqual(b);
});
it('is called by the nearer food near each end', () => {
  let right = 0, all = 0;
  for (const a of foods) for (const b of foods) if (a !== b) { all++; if (nearest(bread, blend(bread, a.s, b.s, .1))[0]!.l.id === a.l.id) right++; }
  expect(right / all).toBeGreaterThan(.9);
});
