import { describe, expect, it } from 'vitest';
import { along, change, hold, trace, turn, type Pin } from '../../../packages/engine/src/index.ts';
import { bread } from '../src/index.ts';
import { food, foods, sound } from './help.ts';

describe('one knob pinned as the main goal', () => {
  it('stays put while any other knob turns, on every food', () => {
    let far = 0;
    for (const { l, s } of foods) {
      const [goal, other] = l.knobs as [string, string], pin: Pin = { trait: goal, value: bread.measure(s)[goal]! };
      for (const way of [-1, 1]) {
        const track = trace(bread, s, other, 4, [way], pin), stops = way > 0 ? track.up : track.down;
        far += Math.abs(stops.at(-1)!.value - track.from);
        for (const x of stops) expect(Math.abs(bread.measure(along(bread, s, track, x.value))[goal]! - pin.value), `${l.name}: ${goal} while ${other} turns`).toBeLessThan(1.6);
      }
    }
    // Holding one knob must not freeze the rest.
    console.log('average room left', (far / foods.length).toFixed(1)); expect(far / foods.length).toBeGreaterThan(8);
  }, 60000);
  it('is won back after an ingredient or the oven changes', () => {
    let near = 0, n = 0, worst = 0;
    for (const { l, s } of foods) for (const goal of l.knobs.slice(0, 2)) {
      const pin: Pin = { trait: goal, value: bread.measure(s)[goal]! }, id = s.on['bread:sugar'] ? 'bread:sugar' : 'bread:water';
      if (!s.on[id]) continue;
      const moved = change(bread, s, id, s.amount[id]! * 1.15).state, before = Math.abs(bread.measure(moved)[goal]! - pin.value);
      const t0 = performance.now(), back = hold(bread, { ...moved, timeCeiling: Math.max(moved.timeCeiling, bread.minutes(moved)) }, pin, [id]); worst = Math.max(worst, performance.now() - t0);
      const after = Math.abs(bread.measure(back)[goal]! - pin.value);
      expect(after, `${l.name} ${goal}`).toBeLessThanOrEqual(before + .5); expect(back.locks).toEqual(moved.locks); if (!bread.problem(moved)) { expect(bread.problem(back)).toBeNull(); expect(back.amount[id]).toBeCloseTo(moved.amount[id]!, 1); }
      sound(back); n++; if (after < 2) near++;
    }
    console.log('won back', near, 'of', n, 'slowest ms', worst.toFixed(0)); expect(near / n).toBeGreaterThan(.8);
  }, 60000);
  it('gives way within reason: it never breaks a recipe or runs past the time allowed', () => {
    for (const { l, s } of foods) for (const v of [5, 95]) { const r = turn(bread, s, l.knobs[0]!, v, 4, { trait: l.knobs[0]!, value: v }); expect(bread.problem(r.state)).toBeNull(); expect(bread.minutes(r.state)).toBeLessThanOrEqual(Math.max(s.timeCeiling, bread.minutes(s)) + .5); }
  }, 60000);
  it('says so when the pin is what stops another knob', () => {
    const s = food('focaccia'), m = bread.measure(s), found = bread.traits.filter(t => t.id !== 'airiness').flatMap(t => [5, 95].map(v => turn(bread, s, t.id, v, 4, { trait: 'airiness', value: m['airiness']! }))).filter(r => r.blockers[0]?.kind === 'pin');
    expect(found.length).toBeGreaterThan(0); expect(found[0]!.blockers[0]!.text).toContain('airiness is pinned');
  }, 60000);
});
