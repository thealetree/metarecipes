import { describe, expect, it } from 'vitest';
import { bread, BASICS, doorway, FOODSTUFF, HEATS, lacks, nearest, PANS, reach, wants, within, type Stock } from '../src/index.ts';
import { food, foods, rng, sound, steps } from './help.ts';

const ALL = [...FOODSTUFF, ...HEATS, ...PANS], without = (...ids: string[]): Stock => new Set(ALL.filter(x => !ids.includes(x)));
describe('the pantry', () => {
  it('with everything in it, every food is made as it comes', () => {
    const r = reach(bread, new Set(ALL)); expect(r.can.size).toBe(foods.length); expect(r.next).toEqual([]);
    for (const { s } of foods) expect(within(bread, s, new Set(ALL))!.state).toBe(s);
  });
  it('swaps what has a stand-in, and says so', () => {
    const m = within(bread, food('focaccia'), without('bread:breadFlour', 'bread:sugar'))!;
    expect(m.swaps).toContainEqual({ from: 'bread:breadFlour', to: 'bread:plainFlour' }); sound(m.state); steps(m.state);
    expect(within(bread, food('sourdough'), without('pan:dutchOven'))!.swaps[0]!.from).toBe('pan:dutchOven');
  });
  it('never swaps what makes it that food', () => {
    expect(within(bread, food('croissants'), without('bread:butter'))).toBeNull();
    expect(within(bread, food('sponge'), without('bread:egg'))).toBeNull();
    expect(wants(bread, food('croissants'), without('bread:butter', 'bread:sugar'))).toEqual(['bread:butter']);
  });
  it('names the one missing thing that opens the most', () => {
    const r = reach(bread, new Set(BASICS)); expect(r.can.has('pancakes') || r.can.has('crepes')).toBe(true); expect(r.can.has('focaccia')).toBe(false);
    expect(r.next[0]!.id).toBe('bread:yeast');
    const more = reach(bread, new Set([...BASICS, r.next[0]!.id])); expect(more.can.size).toBe(r.can.size + r.next[0]!.opens.length);
  });
  it('whatever is in it, recipes made from it work and use nothing else', () => {
    const roll = rng(5); let made = 0;
    for (let i = 0; i < 30; i++) {
      const stock = new Set(ALL.filter(() => roll() < .35 + roll() * .6));
      for (const { l, s } of foods.filter((_, k) => k % 6 === i % 6)) { const m = within(bread, s, stock); if (!m) continue; made++; expect(lacks(m.state, stock), l.id).toEqual([]); expect(bread.problem(m.state)).toBeNull(); expect(nearest(bread, m.state)[0]!.l.id).toBe(l.id); sound(m.state); steps(m.state); }
    }
    expect(made).toBeGreaterThan(15);
  }, 30000);
  it('no doorway brings in something that isn’t there', () => {
    const stock = new Set([...BASICS, 'bread:yeast']), foodsHere = reach(bread, stock).can, kitchen = { foods: foodsHere, ok: (s: Parameters<typeof lacks>[0]) => !lacks(s, stock).length }; let found = 0;
    for (const s of [...foodsHere.values()].slice(0, 9)) for (const t of ['tanginess', 'crispness', 'airiness', 'sweetness', 'earthiness']) { const d = doorway(bread, s, t, 1, null, kitchen); if (d) { found++; expect(lacks(d.state, stock)).toEqual([]); expect(bread.problem(d.state)).toBeNull(); } }
    expect(found).toBeGreaterThan(5);
  }, 30000);
});
