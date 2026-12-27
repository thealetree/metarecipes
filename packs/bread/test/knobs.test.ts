import { describe, expect, it } from 'vitest';
import { copy, suggest, toggle, turn, fitTime } from '../../../packages/engine/src/index.ts';
import { bread } from '../src/index.ts';
import { hydration } from '../src/dough.ts';
import { foods, sound } from './help.ts';

describe('turning knobs', () => {
  it.each(foods)('$l.name: every knob to 20 and 80 arrives, or says what is in the way', ({ s }) => {
    for (const t of bread.traits) for (const to of [20, 80]) {
      const r = turn(bread, s, t.id, to);
      sound(r.state);
      expect(bread.minutes(r.state)).toBeLessThanOrEqual(s.timeCeiling + 1);
      expect(r.state.on).toEqual(s.on); expect(r.state.pick).toEqual(s.pick);
      if (Math.abs(r.reached - to) > 5) { expect(r.blockers.length, `${t.id} to ${to}`).toBeGreaterThan(0); expect(r.blockers[0]!.text).toMatch(/\.$/); }
    }
  }, 60000);
  it('dragging away and back restores the exact recipe', () => {
    for (const { s } of foods) for (const t of bread.traits) {
      const before = JSON.stringify(s), v = bread.measure(s)[t.id]!;
      turn(bread, s, t.id, 90, 8); turn(bread, s, t.id, 10, 8);
      expect(JSON.stringify(turn(bread, s, t.id, v).state)).toBe(before);
    }
  }, 60000);
  it('leaves locks alone', () => {
    for (const { s } of foods) {
      const ids = bread.controls.filter(c => c.solve && s.on[c.id]).map(c => c.id), l = { ...copy(s), locks: ids.filter((_, i) => i % 2 === 0) };
      for (const t of bread.traits) { const r = turn(bread, l, t.id, 80, 15); for (const id of l.locks) expect(r.state.amount[id]).toBe(s.amount[id]); }
    }
  }, 60000);
  it('lets safety move a lock, and says why', () => {
    const s = copy(foods[1]!.s);
    s.amount['bread:rise'] = 300; s.locks = ['bread:rise'];
    const r = toggle(bread, s, 'bread:milk', true);
    expect(r.state.amount['bread:rise']).toBeLessThan(120);
    expect(r.notes.find(n => n.id === 'bread:rise')?.why).toMatch(/two hours/);
  });
  it('fits less time, or says it cannot', () => {
    const f = foods[1]!.s, a = fitTime(bread, f, 180), b = fitTime(bread, f, 30);
    expect(a.fits).toBe(true); expect(a.minutes).toBeLessThanOrEqual(181); expect(b.fits).toBe(false);
  });
  it('suggests at most three switches that really help, without applying them', () => {
    let any = 0;
    for (const { s } of foods) for (const t of ['tanginess', 'airiness', 'flakiness']) {
      const before = JSON.stringify(s), here = turn(bread, s, t, 80).reached, out = suggest(bread, s, t, 80);
      expect(out.length).toBeLessThanOrEqual(3); expect(JSON.stringify(s)).toBe(before);
      for (const x of out) { any++; expect(Math.abs(80 - x.reached)).toBeLessThan(Math.abs(80 - here)); expect(bread.problem(x.state)).toBeNull(); }
    }
    expect(any).toBeGreaterThan(5);
  }, 60000);
  it('adds water when whole wheat goes in', () => {
    const r = toggle(bread, foods[1]!.s, 'bread:wholeWheat', true).state;
    expect(hydration(r)).toBeGreaterThan(hydration(foods[1]!.s) + 1);
  });
});

