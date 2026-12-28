import { describe, expect, it } from 'vitest';
import { along, trace, type State } from '../../../packages/engine/src/index.ts';
import { bread, cookBy, doorway, nearest, wayOf, WAYS, type Way } from '../src/index.ts';
import { food, foods, sound, steps } from './help.ts';

const name = (s: State) => nearest(bread, s)[0]!.l.id;
const limit = (s: State, trait: string, dir: 1 | -1, step = 6) => { const k = trace(bread, s, trait, step, [dir]); return along(bread, s, k, (dir > 0 ? k.up : k.down).at(-1)!.value); };
const TURN = bread.traits.map(t => t.id);

describe('what lies past a knob’s limit', () => {
  it('is always a recipe that works and goes further the same way', () => {
    let slow = 0, n = 0;
    for (const { l, s } of foods) for (const trait of l.knobs) for (const dir of [1, -1] as const) {
      const at = limit(s, trait, dir), t0 = performance.now(), d = doorway(bread, at, trait, dir); slow = Math.max(slow, performance.now() - t0);
      if (!d) continue;
      n++; expect(bread.problem(d.state), `${l.name} ${trait}`).toBeNull(); sound(d.state); steps(d.state);
      expect((d.value - bread.measure(at)[trait]!) * dir).toBeGreaterThan(1.5); expect(d.food || d.extra).toBeTruthy();
      if (d.food) expect(name(d.state)).toBe(d.food);
    }
    console.log('doorways', n, 'slowest ms', slow.toFixed(1)); expect(n).toBeGreaterThan(200);
  }, 60000);
  it('takes noodles where a cook would expect', () => {
    const s = food('eggNoodles'), to = (t: string, d: 1 | -1 = 1) => doorway(bread, limit(s, t, d), t, d)!;
    expect(to('crispness').food).toBe('crackers'); expect(to('airiness').food).toBe('steamedBuns'); expect(to('sweetness').extra).toEqual({ id: 'bread:sugar', on: true }); expect(to('flakiness').food).toBeTruthy(); expect(to('browning').food).toBeTruthy();
  });
  it('leads from noodles to most of the other foods, one doorway at a time', () => {
    const seen = new Map([['eggNoodles', 0]]); let edge: State[] = [food('eggNoodles')];
    for (let hop = 1; hop <= 4; hop++) { const next: State[] = [];
      for (const s of edge) for (const t of TURN) for (const dir of [1, -1] as const) { const d = doorway(bread, limit(s, t, dir, 10), t, dir); if (d?.food && !seen.has(d.food)) { seen.set(d.food, hop); next.push(d.state); } }
      edge = next; }
    console.log('reached', seen.size, 'of', foods.length, [...seen].map(([k, v]) => k + v).join(' '), '| missing', foods.map(f => f.l.id).filter(x => !seen.has(x)).join(' ')); expect(seen.size).toBeGreaterThan(24);
    expect(['sourdough', 'sandwichLoaf', 'baguette', 'focaccia', 'ciabatta'].some(x => seen.has(x))).toBe(true);
  }, 90000);
  it('respects locks', () => {
    for (const id of ['eggNoodles', 'sourdough', 'biscuits']) { const s = { ...food(id), locks: ['bread:salt', 'bread:thick'] };
      for (const t of TURN) for (const dir of [1, -1] as const) { const d = doorway(bread, s, t, dir); if (!d) continue; expect(d.state.locks).toEqual(s.locks); expect(d.state.on['bread:salt']).toBe(true); expect(d.state.amount['bread:salt']).toBeCloseTo(s.amount['bread:salt']!, 4); } }
  }, 60000);
  it('leans toward foods that keep a pinned knob', () => {
    const s = food('eggNoodles'), v = bread.measure(s)['chewiness']!, off = (d: ReturnType<typeof doorway>) => Math.abs(bread.measure(d!.state)['chewiness']! - v);
    expect(off(doorway(bread, s, 'airiness', 1, { trait: 'chewiness', value: v }))).toBeLessThanOrEqual(off(doorway(bread, s, 'airiness', 1)) + .01);
  });
});
describe('choosing how it is cooked', () => {
  it('always gives a recipe that works, cooked that way', () => {
    for (const { l, s } of foods) for (const w of Object.keys(WAYS) as Way[]) { const c = cookBy(bread, s, w); expect(wayOf(c), `${l.name}, ${w}`).toBe(w); expect(bread.problem(c)).toBeNull(); sound(c); steps(c); }
  }, 60000);
  it('turns noodles into crackers when they go in an oven, whichever oven', () => {
    for (const heat of ['home', 'convection', 'toaster', 'airFryer', 'pizzaOven']) { const c = cookBy(bread, food('eggNoodles'), 'bake', heat); expect(c.pick['source']).toBe(heat); expect(name(c)).toBe('crackers'); }
  });
});
