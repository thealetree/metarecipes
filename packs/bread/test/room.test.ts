import { expect, it } from 'vitest';
import { along, copy, settle, trace } from '../../../packages/engine/src/index.ts';
import { bread, build, LANDMARKS, loading, panfuls, repan, room, write } from '../src/index.ts';
import { food } from './help.ts';

it('every food starts in a pan that suits it', () => { for (const l of LANDMARKS) expect(room(build(bread, l)), l.name).toBeNull(); });
it('turning a knob never changes the batches', () => {
  for (const l of LANDMARKS.filter((_, i) => i % 6 === 0)) { const s = build(bread, l); for (const k of l.knobs.slice(0, 2)) { const t = trace(bread, s, k, 5); for (const v of [0, 25, 50, 75, 100]) expect(along(bread, s, t, v).pick['loads']).toBe(s.pick['loads']); } }
});
it('too much for the pan: every offer really fits, and only batches bake for longer', () => {
  for (const id of ['focaccia', 'sourdough', 'burgerBuns', 'sandwichLoaf', 'butterCake', 'pizza', 'crackers']) for (const by of [2, 3]) {
    const l = LANDMARKS.find(x => x.id === id); if (!l) continue;
    const s = copy(build(bread, l)); s.scale.value *= by; const r = room(s); if (!r) continue;
    expect(r.kind).toBe('over'); expect(r.offers.length, id).toBeGreaterThan(0);
    for (const o of r.offers) { expect(bread.problem(o.state), `${id} ${o.name}`).toBeNull(); expect(panfuls(o.state), `${id} ${o.name}`).toBeLessThanOrEqual(loading(o.state).holds * 1.1 + 1e-6); expect(room(o.state)?.kind).not.toBe('over');
      if (o.id === 'batches') expect(bread.minutes(o.state)).toBeGreaterThan(bread.minutes(s)); if (o.id !== 'less') expect(bread.grams(o.state)).toEqual(bread.grams(s)); }
  }
});
it('there is always a way out, however thin it gets', () => { const s = copy(food('sourdough')); s.amount['bread:thick'] = 8; expect(room(s)!.offers.length).toBeGreaterThan(0); });
it('dough that did not fit fills a bigger pan before it gets thinner', () => {
  const s = copy(food('focaccia')); s.scale.value *= 1.8; const t = copy(s); t.pick['size'] = 'large';
  const big = settle(bread, repan(s, t)).state; expect(big.amount['bread:thick']!).toBeGreaterThan(s.amount['bread:thick']! * .9); expect(room(big)).toBeNull();
});
it('two pans need an ordinary oven, and the recipe says how', () => {
  const s = copy(food('focaccia')); s.pick['loads'] = 'pair'; const one = copy(s); one.pick['loads'] = 'one'; expect(bread.minutes(s)).toBe(bread.minutes(one)); expect(write(s).find(x => x.id === 'cook')!.text).toContain('Use two pans');
  const small = copy(s); small.pick['source'] = 'toaster'; expect(loading(small).turns).toBe(2); expect(write(small).find(x => x.id === 'cook')!.text).toContain('2 batches');
});
it('pancakes add time evenly as there are more of them', () => { const s = food('pancakes'); let last = bread.minutes(s); for (let i = 1; i <= 20; i++) { const t = copy(s); t.scale.value *= 1 + i * .02; const m = bread.minutes(t); expect(m - last).toBeGreaterThan(0); expect(m - last).toBeLessThan(1); last = m; } });
it('making it thinner bit by bit never makes the time jump', () => { const s = food('focaccia'); let last = bread.minutes(s); for (let t = 28; t >= 10; t -= .25) { const x = copy(s); x.amount['bread:thick'] = t; const m = bread.minutes(x); expect(Math.abs(m - last)).toBeLessThan(1.5); last = m; } });
