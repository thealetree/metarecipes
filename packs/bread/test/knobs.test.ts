import { describe, expect, it } from 'vitest';
import { copy, toggle, fitTime } from '../../../packages/engine/src/index.ts';
import { bread } from '../src/index.ts';
import { hydration } from '../src/dough.ts';
import { food } from './help.ts';

describe('turning knobs', () => {
  it('lets safety move a lock, and says why', () => {
    const s = copy(food('focaccia'));
    s.amount['bread:rise'] = 300; s.locks = ['bread:rise'];
    const r = toggle(bread, s, 'bread:milk', true);
    expect(r.state.amount['bread:rise']).toBeLessThan(120);
    expect(r.notes.find(n => n.id === 'bread:rise')?.why).toMatch(/two hours/);
  });
  it('fits less time, or says it cannot', () => {
    const f = food('focaccia'), a = fitTime(bread, f, 180), b = fitTime(bread, f, 30);
    expect(a.fits).toBe(true); expect(a.minutes).toBeLessThanOrEqual(181); expect(b.fits).toBe(false);
  });
  it('adds water when whole wheat goes in', () => {
    const r = toggle(bread, food('focaccia'), 'bread:wholeWheat', true).state;
    expect(hydration(r)).toBeGreaterThan(hydration(food('focaccia')) + 1);
  });
});

