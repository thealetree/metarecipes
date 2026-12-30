import { expect, it } from 'vitest';
import { copy, toggle } from '../../../packages/engine/src/index.ts';
import { bread, chillTo, overnight } from '../src/index.ts';
import { dough, has } from '../src/dough.ts';
import { food, foods, sound, steps } from './help.ts';

it('focaccia goes from the folds to the fridge, then gets longer to wake up', () => {
  const n = overnight(food('focaccia'))!, w = steps(n).map(x => x.id);
  expect(n.amount['bread:cold']).toBe(12); expect(n.amount['bread:proof']).toBe(120); expect(w).not.toContain('rise');
  expect(w.indexOf('fold')).toBeLessThan(w.indexOf('cold')); expect(w.indexOf('cold')).toBeLessThan(w.indexOf('proof'));
});
it('every food that rises can rest overnight, and still works', () => {
  for (const { l, s } of foods) {
    const n = overnight(s), rises = (has(s, 'yeast') || has(s, 'starter')) && !has(s, 'cold');
    expect(!!n, l.name).toBe(rises); if (!n) continue;
    expect(bread.problem(n), l.name).toBeNull(); sound(n); steps(n);
    // Neither flat nor overdone by morning.
    const was = dough(s).fermented, now = dough(n).fermented; expect(now, l.name).toBeGreaterThan(was * .9); expect(now, l.name).toBeLessThan(was + .8);
    expect(bread.measure(n)['airiness']!, l.name).toBeGreaterThan(bread.measure(s)['airiness']! - 2);
    expect(overnight(n), l.name).toBeNull();
  }
});
it('dough with egg or milk still keeps to two hours out of the fridge', () => {
  for (const id of ['milkBread', 'challah', 'burgerBuns', 'doughnuts']) { const n = overnight(food(id))!; const out = ['fold', 'rest', 'rise', 'proof'].reduce((t, k) => t + (has(n, k) ? n.amount[`bread:${k}`]! * (k === 'fold' ? 15 : 1) : 0), 0); expect(out, id).toBeLessThanOrEqual(120.001); }
});
it('a slow dough keeps part of its first rise', () => { const n = overnight(food('baguette'))!; expect(has(n, 'rise')).toBe(true); expect(n.amount['bread:rise']).toBeLessThan(food('baguette').amount['bread:rise']!); });
it('locked waits stay as they were', () => {
  const s = copy(food('focaccia')); s.locks = ['bread:rise', 'bread:proof']; const n = overnight(s)!;
  expect(has(n, 'rise')).toBe(true); expect(n.amount['bread:rise']).toBe(s.amount['bread:rise']); expect(n.amount['bread:proof']).toBe(s.amount['bread:proof']);
});
it('is not offered without yeast, or while the recipe has a problem', () => {
  expect(overnight(toggle(bread, food('focaccia'), 'bread:yeast', false).state)).toBeNull();
});
it('the fridge fills the time until a meal, and never runs past it', () => {
  for (const { l, s } of foods) for (const h of [14, 21.5, 30, 45]) {
    const n = chillTo(s, h * 60); if (!overnight(s) && !has(s, 'cold')) { expect(n, l.name).toBeNull(); continue; }
    expect(n, `${l.name} ${h}`).not.toBeNull(); expect(bread.problem(n!), l.name).toBeNull(); expect(bread.minutes(n!)).toBeLessThanOrEqual(h * 60 + 1e-6); expect(bread.minutes(n!), l.name).toBeGreaterThan(h * 60 - 30); steps(n!);
    expect(bread.measure(n!)['airiness']!, `${l.name} ${h}`).toBeGreaterThan(bread.measure(s)['airiness']! - 4);
  }
  expect(chillTo(food('focaccia'), 5 * 60)).toBeNull(); expect(chillTo(food('focaccia'), 80 * 60)).toBeNull();
});
