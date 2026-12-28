import { expect, it } from 'vitest';
import { copy, type State } from '../../../packages/engine/src/index.ts';
import { bread, crusty, lidded, relid, withLid } from '../src/index.ts';
import { food, foods, steps } from './help.ts';

const m = (s: State, k: string) => bread.measure(s)[k]!;
const lid = (s: State, v: number | null) => { const n = copy(s); n.on['bread:lid'] = v !== null; if (v !== null) n.amount['bread:lid'] = v; return n; };
const on = (s: State, surface: string) => { const n = copy(s); n.pick['surface'] = surface; return n; };

it('hole size runs from sandwich bread to pan de cristal', () => {
  const order = ['panDeCristal', 'ciabatta', 'sourdough', 'ryeBread', 'sandwichLoaf'].map(id => m(food(id), 'holes'));
  order.slice(1).forEach((v, i) => expect(order[i]!).toBeGreaterThan(v + 5));
  expect(order[0]).toBeGreaterThan(90); expect(order.at(-1)).toBeLessThan(10);
  // Light is not the same as open: cake is full of air in tiny bubbles.
  expect(m(food('sponge'), 'airiness')).toBeGreaterThan(70); expect(m(food('sponge'), 'holes')).toBeLessThan(5);
});
it('water opens the crumb, and kneading and butter close it', () => {
  const s = food('sourdough'), more = (id: string, v: number) => { const n = copy(s); n.on[`bread:${id}`] = true; n.amount[`bread:${id}`] = v; return m(n, 'holes'); };
  expect(more('water', 78)).toBeGreaterThan(m(s, 'holes') + 5); expect(more('knead', 12)).toBeLessThan(m(s, 'holes') - 5); expect(more('butter', 12)).toBeLessThan(m(s, 'holes') - 5);
});
it('a lid on first and then off is crispest; never lifting it is soft and pale', () => {
  const s = food('sourdough'), c = [null, 20, 40, 60, 80, 100].map(v => m(lid(s, v), 'crispness'));
  const best = c.indexOf(Math.max(...c)); expect([2, 3]).toContain(best); expect(c[3]!).toBeGreaterThan(c[0]! + 4); expect(c[5]!).toBeLessThan(c[0]! - 20);
  expect(m(lid(s, 100), 'browning')).toBeLessThan(m(s, 'browning') - 20); expect(m(s, 'airiness')).toBeGreaterThan(m(lid(s, null), 'airiness') + 1);
  // No jumps along the way.
  for (let v = 10; v < 100; v += 1) for (const k of ['crispness', 'browning', 'airiness', 'holes']) expect(Math.abs(m(lid(s, v), k) - m(lid(s, v + 1), k))).toBeLessThan(4);
});
it('the recipe says when the lid comes off, and the two parts add up', () => {
  const s = food('sourdough'), w = steps(s), a = w.find(x => x.id === 'covered')!, b = w.find(x => x.id === 'cook')!;
  expect(a.text).toMatch(/lid on/); expect(b.text).toMatch(/^Take the lid off/); expect(a.minutes / (a.minutes + b.minutes)).toBeCloseTo(.6, 5);
  expect(bread.minutes(s)).toBeCloseTo(bread.minutes(lid(s, null)), 6); expect(steps(lid(s, null)).some(x => x.id === 'covered')).toBe(false);
  const twice = copy(s); twice.pick['loads'] = '2'; expect(steps(twice).find(x => x.id === 'cook')!.text).toMatch(/Each time, keep the lid on/);
  expect(steps(lid(s, 100)).find(x => x.id === 'cook')!.text).toMatch(/lid on the whole time/);
});
it('the lid only counts where there is one', () => {
  const s = on(food('sourdough'), 'sheet'); expect(lidded(s)).toBe(false); expect(m(s, 'crispness')).toBeCloseTo(m(lid(s, null), 'crispness'), 9);
  const back = relid(lid(s, null), on(lid(s, null), 'cloche')); expect(back.on['bread:lid']).toBe(true);
  const off = lid(food('sourdough'), null); expect(relid(off, copy(off)).on['bread:lid']).toBe(false);
  expect(withLid(on(lid(food('sandwichLoaf'), null), 'lidded')).amount['bread:lid']).toBe(100);
});
it('suggests a lid to crusty loaves that lack one, and to nothing else', () => {
  const said = foods.filter(f => crusty(f.s)).map(f => f.l.id); expect(said).toEqual(['ryeBread']);
  for (const s of [on(food('sourdough'), 'stone'), lid(food('sourdough'), null)]) { const c = crusty(s)!; expect(c.gain).toBeGreaterThan(1); expect(bread.problem(c.state)).toBeNull(); expect(c.state.on['bread:lid']).toBe(true); expect(crusty(c.state)).toBeNull(); }
});
it('a domed bread oven works like a Dutch oven, but the dough is set down on its base', () => {
  const s = on(food('sourdough'), 'breadOven'); expect(bread.problem(s)).toBeNull(); expect(lidded(s)).toBe(true);
  for (const k of ['crispness', 'airiness', 'browning', 'holes']) expect(Math.abs(m(s, k) - m(food('sourdough'), k))).toBeLessThan(4);
  const w = steps(s); expect(w.find(x => x.id === 'covered')!.text).toMatch(/^Set the dough on the hot base of the bread oven, cover it with the domed lid and bake/); expect(w.map(x => x.text).join(' ')).not.toMatch(/Lower the dough/);
  expect(w.find(x => x.id === 'heat')!.text).toContain('with the bread oven and its lid inside'); expect(w.find(x => x.id === 'heat')!.ahead).toBe(40);
  const hint = crusty(on(food('sourdough'), 'stone'), 'breadOven')!; expect(hint.name).toBe('Use a bread oven'); expect(hint.state.pick['surface']).toBe('breadOven');
  const fire = copy(s); fire.pick['source'] = 'campfire'; expect(bread.problem(fire)).not.toBeNull();
});
