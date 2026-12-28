import { expect, test } from 'vitest';
import { change, copy, toggle } from '../../../packages/engine/src/index.ts';
import { bread, build, LANDMARKS } from '../src/index.ts';

const loaf = (name: string) => build(bread, LANDMARKS.find(l => l.name === name)!), rise = (s: ReturnType<typeof loaf>) => s.amount['bread:rise']!;
test('more yeast shortens the rise, less lengthens it, and a locked rise stays', () => {
  const s = loaf('focaccia'), y = s.amount['bread:yeast']!;
  expect(rise(change(bread, s, 'bread:yeast', y * 1.6).state)).toBeLessThan(rise(s)); expect(rise(change(bread, s, 'bread:yeast', y / 3).state)).toBeGreaterThan(rise(s) * 1.5);
  const held = copy(s); held.locks.push('bread:rise'); expect(rise(change(bread, held, 'bread:yeast', y / 3).state)).toBe(rise(s));
});
test('starter on top of yeast adds tang and both stay in; taking the yeast out leaves a longer rise', () => {
  const s = loaf('focaccia'), both = toggle(bread, s, 'bread:starter', true).state, only = toggle(bread, both, 'bread:yeast', false).state;
  expect(both.on['bread:yeast'] && both.on['bread:starter']).toBe(true); expect(bread.measure(both)['tanginess']!).toBeGreaterThan(bread.measure(s)['tanginess']! + 5);
  expect(only.on['bread:starter']).toBe(true); expect(rise(only)).toBeGreaterThan(rise(both) * 1.5); expect(bread.problem(only)).toBeNull();
});
