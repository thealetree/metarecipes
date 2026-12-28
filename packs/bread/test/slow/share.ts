import { describe, expect, it } from 'vitest';
import { along, control, copy, suggest, trace, turn } from '../../../../packages/engine/src/index.ts';
import { bread } from '../../src/index.ts';
import { part, sound } from '../help.ts';

/** The slow checks for one share of the foods. Each share is its own file, so they run side by side. */
export function slow(n: number, of: number) {
const foods = part(n, of);
describe('turning knobs', () => {
  it.each(foods)('$l.name: every knob to 20 and 80 arrives, or says what is in the way', ({ s }) => {
    for (const t of bread.traits) for (const to of [20, 80]) {
      const r = turn(bread, s, t.id, to);
      sound(r.state);
      expect(bread.minutes(r.state)).toBeLessThanOrEqual(s.timeCeiling * 1.005 + 1);
      expect(r.state.on).toEqual(s.on); expect(r.state.pick).toEqual(s.pick);
      if (Math.abs(r.reached - to) > 5) { expect(r.blockers.length, `${t.id} to ${to}`).toBeGreaterThan(0); expect(r.blockers[0]!.text).toMatch(/\.$/); }
    }
  }, 60000);
  it('dragging away and back restores the exact recipe', () => {
    for (const { s } of foods) for (const t of bread.traits) {
      const before = JSON.stringify(s), v = bread.measure(s)[t.id]!;
      turn(bread, s, t.id, 90); turn(bread, s, t.id, 10);
      expect(JSON.stringify(turn(bread, s, t.id, v).state)).toBe(before);
    }
  }, 60000);
  it('leaves locks alone', () => {
    for (const { s } of foods) {
      const ids = bread.controls.filter(c => c.solve && s.on[c.id]).map(c => c.id), l = { ...copy(s), locks: ids.filter((_, i) => i % 2 === 0) };
      for (const t of bread.traits) { const r = turn(bread, l, t.id, 80); for (const id of l.locks) expect(r.state.amount[id]).toBe(s.amount[id]); }
    }
  }, 60000);
  it('suggests at most three switches that really help, without applying them', () => {
    let any = 0;
    for (const { s } of foods) for (const t of ['tanginess', 'airiness', 'flakiness']) {
      const before = JSON.stringify(s), here = turn(bread, s, t, 80).reached, out = suggest(bread, s, t, 80);
      expect(out.length).toBeLessThanOrEqual(3); expect(JSON.stringify(s)).toBe(before);
      for (const x of out) { any++; expect(Math.abs(80 - x.reached)).toBeLessThan(Math.abs(80 - here)); expect(bread.problem(x.state)).toBeNull(); }
    }
    expect(any).toBeGreaterThan(0);
  }, 60000);
});
it('no knob jumps when any amount changes a little, even where the method switches', () => {
  // Effort may step, because a different method really is more or less work.
  for (const { l, s } of foods) for (const c of bread.controls) {
    if (!c.solve || !s.on[c.id]) continue;
    const { min, max } = control(bread, c.id);
    let last: Record<string, number> | null = null;
    for (let i = 0; i <= 400; i++) {
      const t = copy(s);
      t.amount[c.id] = c.log ? min * (max / min) ** (i / 400) : min + (max - min) * i / 400;
      const m = bread.measure(t);
      if (last) for (const k in m) if (k !== 'effort') expect(Math.abs(m[k]! - last[k]!), `${l.name}: ${k} at ${c.name} ${t.amount[c.id]!.toFixed(1)}`).toBeLessThan(4);
      last = m;
    }
  }
}, 60000);

describe.each(foods)('turning any knob on $l.name', ({ s }) => {
  it('carries the others along without leaps, and never breaks the recipe', () => {
    for (const { id } of bread.traits) {
      const track = trace(bread, s, id);
      for (const stops of [track.down, track.up]) {
        let last: Record<string, number> | null = null;
        const from = track.from, to = stops.at(-1)!.value, n = Math.max(1, Math.ceil(Math.abs(to - from) * 2));
        for (let i = 0; i <= n; i++) {
          const t = along(bread, s, track, from + (to - from) * i / n), m = bread.measure(t);
          expect(bread.problem(t), `${id} at ${m[id]!.toFixed(0)}`).toBeNull();
          // Half a point of one knob. Effort may step when the method changes; the screen eases that.
          if (last) for (const k in m) if (k !== 'effort') expect(Math.abs(m[k]! - last[k]!), `${id} at ${m[id]!.toFixed(0)}: ${k}`).toBeLessThan(6);
          last = m;
        }
      }
    }
  }, 60000);
});
}
