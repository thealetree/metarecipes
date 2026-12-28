import { expect, it } from 'vitest';
import { recover } from '../../../app/src/recover.ts';
import { bread, CONTROL_CODES, fromLink, PICK_CODES, toLink, TRAIT_CODES } from '../src/index.ts';
import { foods } from './help.ts';

const OLD = '1.001r9s-03dw0-071h8o-0gdw0-0j1gs-0ryq0-0t334-0w4i1c-0x99c-0z12kw-101lvc-119uxs-121aao-181jk0-190.05000705080105.3uw-v9.030b0201090a';
it('every food survives a trip through a link, to the gram', () => {
  for (const { l, s } of foods) {
    const text = toLink(s, l.knobs), x = fromLink(text)!, back = recover(x.state)!; expect(text.length, l.id).toBeLessThan(330); expect(encodeURIComponent(text)).toBe(text); expect(x.knobs).toEqual(l.knobs); expect(back.pick).toEqual(s.pick);
    const a = bread.grams(s), b = bread.grams(back); expect(Object.keys(b)).toEqual(Object.keys(a)); for (const k in a) expect(b[k]!).toBeCloseTo(a[k]!, 1); expect(bread.minutes(back)).toBeCloseTo(bread.minutes(s), 1); expect(bread.problem(back)).toBeNull();
  }
});
it('everything has a place in a link, and places never move', () => {
  for (const c of bread.controls) expect(CONTROL_CODES).toContain(c.id.replace('bread:', '')); for (const t of bread.traits) expect(TRAIT_CODES).toContain(t.id);
  for (const [k, ids] of Object.entries(bread.picks)) for (const id of ids) expect(PICK_CODES.find(p => p[0] === k)![1]).toContain(id);
  // If one of these fails, a list was reordered and every shared link would open the wrong recipe. Add to the end instead.
  expect(CONTROL_CODES.slice(0, 46).join(' ')).toMatchSnapshot(); expect(TRAIT_CODES.slice(0, 19).join(' ')).toMatchSnapshot(); expect(PICK_CODES.map(([k, v]) => `${k}: ${v.join(' ')}`)).toMatchSnapshot();
});
it('a link shared on December 28, 2026 still opens the same recipe', () => {
  const back = recover(fromLink(OLD)!.state)!; expect(Object.fromEntries(Object.entries(bread.grams(back)).map(([k, g]) => [k, +g.toFixed(1)]))).toMatchSnapshot(); expect(back.pick).toMatchSnapshot();
});
it('refuses damaged links and never trusts what is in one', () => {
  for (const x of ['', '1', '2.00a.00.1-1.', '1.zz1.00.1-1.', '1.<b>.00.1-1.', `1.${'00a-'.repeat(900)}00a.00.1-1.`]) expect(fromLink(x), x).toBeNull();
  const wild = recover(fromLink('1.00zzzzzz-07zzzzzz-0szzzzzz.zzzzzzzzzzzzzz.zzzzzz-zzzzzz.zz')!.state)!; for (const c of bread.controls) expect(wild.amount[c.id]!).toBeLessThanOrEqual(c.max); expect(wild.scale.value).toBeLessThanOrEqual(5000);
});
