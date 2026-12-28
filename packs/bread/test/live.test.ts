import { describe, expect, it } from 'vitest';
import { accept, begin, onStep, slipAmount, slipControl, undo } from '../../../packages/engine/src/index.ts';
import { bread, build, LANDMARKS, write } from '../src/index.ts';
import { FLOURS } from '../src/controls.ts';
import { composition } from '../src/dough.ts';
import { PANTRY } from '../../../packages/pantry/src/index.ts';

const food = (id: string) => build(bread, LANDMARKS.find(l => l.id === id)!);
const foods = LANDMARKS.map(l => ({ l, s: build(bread, l) }));
/** Ratios from raw weights alone, so the check doesn't trust the engine's own percentages. */
const ratios = (g: Record<string, number>) => {
  const p = Object.fromEntries(Object.keys(PANTRY).map(k => [k, g[`bread:${k}`] ?? 0])) as Parameters<typeof composition>[0];
  const c = composition(p), flour = Object.entries(p).filter(([k]) => (FLOURS as readonly string[]).includes(k)).reduce((t, [, x]) => t + x, 0) + p.starter / 2;
  return [c.water / flour, p.salt / flour, c.fat / flour];
};

describe('fixing a slip while cooking', () => {
  it.each(foods)('$l.name: too much or too little of anything, at any step', ({ s }) => {
    const plan = bread.plan(s), want = ratios(bread.grams(s));
    let seen = 0;
    for (let k = 0; k < plan.length; k++) {
      const x = onStep(begin(s), k), inside = new Set(plan.slice(0, k + 1).flatMap(p => p.uses)), fixed = plan.slice(0, k + 1).flatMap(p => p.sets), had = bread.grams(s);
      for (const id of Object.keys(had)) for (const by of [.6, .9, 1.1, 1.5]) {
        const poured = had[id]! * by, out = slipAmount(bread, x, id, poured);
        if (!inside.has(id)) { expect(out).toEqual([]); continue; }
        expect(out.length).toBeGreaterThan(0); expect(out.length).toBeLessThanOrEqual(3);
        for (const c of out) {
          seen++;
          const g = bread.grams(c.state);
          for (const i of inside) expect(g[i]!, `${c.kind} ${i}`).toBeGreaterThanOrEqual((i === id ? poured : had[i]!) - 1e-6);
          for (const v of Object.values(c.add)) expect(v).toBeGreaterThan(0);
          if (!plan[k]!.open) expect(c.add).toEqual({});
          for (const f of fixed) if (!(c.kind === 'match' && f === 'bread:thick')) expect(c.state.amount[f]).toBeCloseTo(s.amount[f]!, 6);
          expect(c.state.on).toEqual(s.on);
          if (!c.beyond.length) { expect(bread.problem(c.state)?.text ?? '').not.toMatch(/safe|shatter|crack/); write(c.state); }
          if (c.kind === 'match' || c.kind === 'topUp') ratios(g).forEach((r, i) => expect(Math.abs(r - want[i]!)).toBeLessThanOrEqual(want[i]! * .02 + 1e-9));
        }
      }
    }
    expect(seen).toBeGreaterThan(30);
  });
  it('focaccia with 350 g of water instead of 308 g', () => {
    const s = food('focaccia'), x = begin(s), out = slipAmount(bread, x, 'bread:water', 350), match = out.find(c => c.kind === 'match')!, leave = out.find(c => c.kind === 'leave')!;
    expect(match.bigger).toBeCloseTo(350 / 308, 6);
    expect(match.add['bread:plainFlour']).toBeCloseTo(200 * (350 / 308 - 1), 3);
    expect(match.state.amount['bread:thick']).toBeGreaterThan(25);
    expect(leave.add).toEqual({}); expect(leave.shift['airiness']).toBeGreaterThan(0); expect(leave.shift['crispness']).toBeLessThan(0);
    const y = accept(x, match, 'bread:water', 350);
    expect(y.actual).toHaveLength(1); expect(undo(y).now).toEqual(s);
  });
  it('a rise that ran twice as long, and an oven that ran cool', () => {
    const s = food('focaccia'), plan = bread.plan(s).map(p => p.id);
    const late = slipControl(bread, onStep(begin(s), plan.indexOf('rise')), 'bread:rise', 120);
    expect(late.at(-1)!.kind).toBe('leave');
    for (const c of late) expect(c.state.amount['bread:rise']).toBe(120);
    const cool = slipControl(bread, onStep(begin(s), plan.indexOf('cook')), 'bread:bake', 425);
    expect(bread.minutes(cool[0]!.state)).toBeGreaterThan(bread.minutes(s));
  });
  it('warns instead of guessing when far too much salt goes in', () => {
    const out = slipAmount(bread, begin(food('focaccia')), 'bread:salt', 30);
    expect(out.find(c => c.kind === 'leave')!.beyond).toContain('bread:salt');
  });
});
