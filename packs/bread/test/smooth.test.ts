import { expect, it } from 'vitest';
import { control, copy } from '../../../packages/engine/src/index.ts';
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
