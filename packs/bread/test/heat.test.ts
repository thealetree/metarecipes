import { describe, expect, it } from 'vitest';
import { change, copy, settle } from '../../../packages/engine/src/index.ts';
import { bread, build, LANDMARKS, SOURCES, SURFACES, write } from '../src/index.ts';
import { food, foods, mend, steps } from './help.ts';

describe('heat', () => {
  const pairs = Object.keys(SOURCES).flatMap(source => Object.keys(SURFACES).map(surface => ({ source, surface })));
  it.each(foods)('$l.name works on every heat, or is refused with a fix that works', ({ s }) => {
    let fine = 0;
    for (const { source, surface } of pairs) {
      const t = copy(s);
      Object.assign(t.pick, s.on['bread:boil'] ? { source, surface, burner: source, pot: surface } : { source, surface });
      const u = settle(bread, t).state;
      if (!bread.problem(u)) fine++;
      const ok = mend(u), T = ok.on['bread:bake'] ? ok.amount['bread:bake']! : ok.on['bread:griddle'] ? ok.amount['bread:griddle']! : null;
      steps(ok);
      const src = SOURCES[ok.pick['source'] as keyof typeof SOURCES], top = SURFACES[ok.pick['surface'] as keyof typeof SURFACES];
      if (T) { expect(T).toBeGreaterThanOrEqual(src.min - 1e-6); expect(T).toBeLessThanOrEqual(src.max + 1e-6); if (!('plate' in src)) expect(T, `${source} ${surface}`).toBeLessThanOrEqual(top.maxF + 1e-6); }
      const words = write(ok).flatMap(x => x.safety).join(' ');
      if ('outdoors' in src && T) expect(words).toMatch(/carbon monoxide/);
      const heat = write(ok).find(x => x.id === 'heat')!.text;
      if (/on the lid/.test(heat)) expect('embers' in src).toBe(true);
      if (ok.on['bread:boil'] || ok.on['bread:steam']) expect(['slab', 'case']).not.toContain(ok.pick['form']);
      if (surface === 'rock' && ok.pick['surface'] === 'rock' && T && !('plate' in src)) expect(words).toMatch(/burst/);
    }
    expect(fine).toBeGreaterThan(0);
  });
  it('refuses bagels with no pot', () => {
    const s = copy(food('bagels')); s.pick['burner'] = 'none';
    expect(bread.problem(s)?.text).toMatch(/pot/);
  });
  it('sets a fan oven 25 degrees lower', () => {
    const s = copy(food('focaccia')); s.pick['source'] = 'convection';
    expect(write(s).find(x => x.id === 'heat')!.text).toMatch(/410°F/);
  });
  it('changing one amount directly keeps its value', () => {
    expect(change(bread, food('focaccia'), 'bread:water', 70).state.amount['bread:water']).toBe(70);
  });
  it('never offers coals on a lid indoors', () => {
    const s = copy(food('shortcrust')); Object.assign(s.pick, { source: 'electric', surface: 'dutchOven' });
    expect(bread.problem(s)?.fix.pick?.['source']).toBe('home');
  });
});

it.each(LANDMARKS)('$name: heat is asked for early enough to be ready', l => {
  const w = write(build(bread, l)), h = w.findIndex(x => x.id === 'heat'); if (h < 0) return;
  const heat = w[h]!, i = w.findIndex(x => x.heatIn !== undefined);
  if (!heat.ahead) { expect(i).toBe(-1); return; }
  expect(i).toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(h); expect(w[i]!.text).toContain('Start the heat');
  expect(w.slice(i, h).reduce((n, x) => n + x.minutes, 0) - w[i]!.heatIn!).toBeCloseTo(heat.ahead, 6);
  for (const x of heat.safety) expect(w[i]!.safety).toContain(x);
});
