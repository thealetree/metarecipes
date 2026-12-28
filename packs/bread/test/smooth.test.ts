import { describe, expect, it } from 'vitest';
import { along, control, copy, trace } from '../../../packages/engine/src/index.ts';
import { bread } from '../src/index.ts';
import { foods } from './help.ts';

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
});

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
  });
});
