// The approved calm flow: main screen for any food, cook mode, live correction, suggestions, all knobs, dark theme.
import { TRAITS, ING, STEPS, el, div, n1, slab, pic, btn, h2, grid, eq, col } from './lib.mjs';

const P = { crust: '#f0a23a', base: '#b65a1c', crumb: '#ffeab8', oil: '#ffd84d' };
const nb = x => x.replace(/(\d) (g|tsp|times|min)</g, '$1&nbsp;$2<');

/* ---------- drawings, all in the same flat pieces ---------- */
const art = {
  focaccia: (t, w, h, o = {}) => slab(t, w, h, { n: 4, count: 18, air: .3, sprigs: 1, ...P, hole: t.bg === '#ffffff' ? '#fff' : '#f3cf8c', ...o }),
  noodles: (t, w, h) => { const n = 7, s = h * .1, top = h * .22, gap = (h * .74 - s) / (n - 1), half = w / 8, a = h * .1;
    return Array.from({ length: n }, (_, i) => { const y = top + i * gap, off = i % 2 ? w * .05 : 0; let d = `M${n1(s / 2 + off + w * .02)} ${n1(y)}`;
      for (let q = 0; q < 7; q++) d += `q${n1(half / 2)} ${n1(q % 2 ? a : -a)} ${n1(half)} 0`; return `<path d="${d}" fill="none" stroke="${['#ffd84d', '#f0a23a', '#ffe08a'][i % 3]}" stroke-width="${n1(s)}" stroke-linecap="round"></path>`; }).join(''); },
  pancakes: (t, w, h) => { const n = 4, ph = h * .19, bw = w * .62; let s = '';
    for (let i = 0; i < n; i++) { const x = (w - bw) / 2 + [0, w * .025, -w * .02, w * .01][i], y = h - (i + 1) * (ph + 2); s += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(bw)}" height="${n1(ph)}" rx="${n1(ph / 2)}" fill="#b65a1c"></rect><rect x="${n1(x + ph * .06)}" y="${n1(y + ph * .3)}" width="${n1(bw - ph * .12)}" height="${n1(ph * .4)}" fill="#ffeab8"></rect>`; }
    const ty = h - n * (ph + 2), bx = w * .46; return s + `<rect x="${n1(bx)}" y="${n1(ty - h * .1)}" width="${n1(w * .1)}" height="${n1(h * .1)}" fill="#ffd84d"></rect>`; },
};

/* ---------- sample states ---------- */
const FOC = { name: 'Focaccia', sub: 'golden, dimpled, soft inside', art: 'focaccia', alt: 'Focaccia, cut through', traits: [['Airiness', 47], ['Stretchiness', 50], ['Crispness', 53], ['Tanginess', 23], ['Richness', 49], ['Earthiness', 28]],
  ing: [['Bread flour', '330 g'], ['Spelt', '58 g'], ['Water', '305 g'], ['Starter', '83 g'], ['Olive oil', '60 g'], ['Salt', '9 g'], ['Yeast', '0.9 g']], tech: 'Fold, bake, hot stone', when: 'Start 1:25 PM, eat 6:00 PM', total: '4 h 35 min, about 25 min hands-on', steps: STEPS,
  first: 'Stir <b>83 g</b> starter and <b>0.9 g</b> yeast into <b>305 g</b> lukewarm water. Add <b>330 g</b> bread flour, <b>58 g</b> spelt, <b>9 g</b> salt and <b>13 g</b> olive oil.' };
const TURNED = { ...FOC, sub: 'drifting toward ciabatta', turned: true, note: 'More water, less spelt', opts: { count: 24, air: .66 }, traits: TRAITS, ing: ING.map(g => g.slice(1)), first: STEPS[0][4] };
const NOO = { name: 'Egg noodles', sub: 'springy, rich, cut by hand', art: 'noodles', alt: 'Wavy egg noodles', traits: [['Chewiness', 58], ['Stretchiness', 44], ['Tenderness', 52], ['Richness', 41], ['Moistness', 47], ['Forgiveness', 60]],
  ing: [['All-purpose flour', '200 g'], ['Eggs', '110 g'], ['Salt', '2 g']], tech: 'Knead, rest, roll, boil', when: 'Start 4:53 PM, eat 6:00 PM', total: '1 h 7 min, about 37 min hands-on',
  steps: [['Mix', '5 min', 5, 'work'], ['Knead', '8 to 10 min', 9, 'work'], ['Rest', '30 min', 30, 'rise'], ['Roll and cut', '20 min', 20, 'work'], ['Boil', '2 to 4 min', 3, 'cook']],
  first: 'Heap <b>200 g</b> flour on the counter and make a well. Add <b>110 g</b> beaten egg, about 2 large, and <b>2 g</b> salt. Pull in flour from the edge until it holds together.' };
const PAN = { name: 'Pancakes', sub: 'thick, soft, a little sweet', art: 'pancakes', alt: 'A stack of four pancakes with butter', traits: [['Airiness', 63], ['Tenderness', 74], ['Sweetness', 30], ['Richness', 38], ['Crispness', 22], ['Forgiveness', 90]],
  ing: [['All-purpose flour', '150 g'], ['Milk', '190 g'], ['Eggs', '50 g'], ['Butter', '30 g'], ['Sugar', '15 g'], ['Baking powder', '8 g'], ['Salt', '2 g']], tech: 'Rest, griddle', when: 'Start 8:31 AM, eat 9:00 AM', total: '29 min, about 21 min hands-on',
  steps: [['Mix the dry', '3 min', 3, 'work'], ['Stir in the wet', '3 min', 3, 'work'], ['Rest', '8 min', 8, 'rise'], ['Griddle', '15 min', 15, 'cook']], first: 'Whisk <b>150 g</b> flour, <b>15 g</b> sugar, <b>8 g</b> baking powder and <b>2 g</b> salt.' };

/* ---------- parts ---------- */
function dial(t, [name, v, was = v, st = ''], size, { label = true, goal } = {}) {
  const pt = (x, r) => { const a = (135 + 2.7 * x) * Math.PI / 180; return `${n1(50 + r * Math.cos(a))} ${n1(50 + r * Math.sin(a))}`; };
  const on = st === 'set', lo = Math.min(v, was), hi = Math.max(v, was), ink = on ? t.setInk : t.ink;
  const [gx, gy] = goal ? pt(goal, 45).split(' ') : [];
  const svg = `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="display: block; flex: none"><circle cx="50" cy="50" r="40" fill="${on ? t.set : t.idle}"></circle>${st ? `<path d="M${pt(lo, 46)}A46 46 0 ${hi - lo > 66 ? 1 : 0} 1 ${pt(hi, 46)}" fill="none" stroke="${on ? t.link : t.dot}" stroke-width="4" stroke-linecap="round"></path>` : ''}${goal ? `<circle cx="${gx}" cy="${gy}" r="4" fill="${t.bg}" stroke="${t.link}" stroke-width="2"></circle>` : ''}<path d="M${pt(v, 29)}L${pt(v, 35)}" stroke="${ink}" stroke-width="4" stroke-linecap="round"></path><text x="50" y="59.5" text-anchor="middle" font-size="27" font-weight="600" fill="${ink}">${v}</text></svg>`;
  if (!label) return svg;
  return el('button', { border: 0, background: 'none', padding: 0, font: 'inherit', color: t.ink, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }, [svg, el('span', { fontSize: 16, fontWeight: 500, lineHeight: 1.2 }, name)], `aria-label="${name}, ${v} of 100${st ? `, was ${was}` : ''}${goal ? `, you asked for ${goal}` : ''}"`);
}
const link = (t, l, st = {}) => btn(t, l, { color: t.link, padding: 0, ...st });
const solid = (t, l, st = {}) => btn(t, l, { background: t.set, color: t.setInk, borderRadius: 26, minHeight: 52, padding: '0 28px', fontSize: 17, width: '100%', ...st });
const head = (t, pad) => div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `12px ${pad}px` }, [el('span', { fontSize: 18, fontWeight: 700 }, 'MetaBread'), div({ display: 'flex', gap: 24 }, [btn(t, 'Find', { padding: 0 }), btn(t, 'Saved', { padding: 0 })])]);
const title = (t, s, size, sub) => div({ textAlign: 'center' }, [el('h1', { margin: 0, fontSize: size, lineHeight: 1, fontWeight: 700, letterSpacing: '-0.03em', color: t.link }, s.name), el('p', { margin: '12px 0 0', fontSize: sub, lineHeight: 1.3, color: t.soft }, s.sub)]);
const food = (t, s, w, h) => pic(w, h, art[s.art](t, w, h, s.opts)).replace(/aria-label="[^"]*"/, `aria-label="${s.alt}"`);
const note = (t, s) => div({ textAlign: 'center' }, [el('p', { margin: '0 0 4px', fontSize: 17, lineHeight: 1.4, color: s.turned ? t.ink : t.soft }, s.note ?? 'Drag a knob sideways'), div({ display: 'flex', justifyContent: 'center', gap: 28 }, [...(s.turned ? ['Undo'] : []), 'More knobs', 'Surprise me'].map(l => link(t, l)))]);
const heading = (s, extra = '') => div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, marginBottom: 16 }, [h2(null, s, 28), extra]);
const list = (kids, tag = 'ul') => el(tag, { listStyle: 'none', margin: 0, padding: 0 }, kids);
const line = (t, kids, st = {}) => el('li', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 56, borderTop: `1px solid ${t.line}`, fontSize: 18, ...st }, kids);
const changed = (t, now, was, st = {}) => el('span', { display: 'inline-flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap' }, [...(was ? [el('span', { fontSize: 16, color: t.soft }, `was ${was}`), el('span', { width: 8, height: 8, borderRadius: 4, background: t.dot }, '')] : []), el('span', { fontWeight: 700, minWidth: 56, textAlign: 'right', ...st }, now)]);
const inIt = (t, s) => div({}, [heading('What’s in it', link(t, '+ Add')), list([...s.ing.map(([n, now, was]) => line(t, [el('span', {}, n), changed(t, now, was)])), line(t, [el('span', {}, 'Technique'), el('span', { color: t.soft, fontSize: 16, textAlign: 'right' }, s.tech)])])]);
function timeline(t, steps, now = -1, h = 32) {
  const tot = steps.reduce((a, x) => a + Math.sqrt(x[2]), 0);
  return div({ display: 'flex', gap: 2 }, steps.map((x, i) => div({ flex: `${n1(Math.sqrt(x[2]) / tot * 100)} 1 0`, minWidth: 20, height: h, background: x[3] === 'work' ? t.work : t[x[3]] + t.wait, color: t.barInk, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 600, ...(i === now ? { outline: `2px solid ${t.ink}`, outlineOffset: '2px' } : {}) }, String(i + 1))), `role="img" aria-label="Timeline: ${steps.map(x => `${x[0]} ${x[1]}`).join(', ')}"`);
}
const recipe = (t, s) => div({}, [heading('Recipe', link(t, 'Open all steps')), div({ fontSize: 18, fontWeight: 700, lineHeight: 1.4 }, s.when), div({ fontSize: 16, color: t.soft, lineHeight: 1.4, marginBottom: 16 }, s.total), timeline(t, s.steps),
  div({ marginTop: 24 }, list(s.steps.map((x, i) => el('li', { borderTop: `1px solid ${t.line}` }, [
    el('button', { font: 'inherit', fontSize: 18, color: t.ink, background: 'none', border: 0, padding: 0, width: '100%', minHeight: 56, display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left', cursor: 'pointer' }, [el('span', { width: 16, color: t.soft }, String(i + 1)), el('span', { flex: '1 1 0', fontWeight: i ? 400 : 700 }, x[0]), el('span', { fontSize: 16, color: t.soft, whiteSpace: 'nowrap' }, x[1])], `aria-expanded="${!i}"`),
    i ? '' : el('p', { margin: '0 0 20px 32px', fontSize: 17, lineHeight: 1.55 }, nb(s.first))])), 'ol')), solid(t, 'Start cooking', { marginTop: 24 })]);
const sure = t => div({ textAlign: 'center' }, el('a', { color: t.soft, fontSize: 16, display: 'inline-flex', minHeight: 44, alignItems: 'center' }, 'How sure is this?', 'href="#sure"'));

/* ---------- main screen ---------- */
const top = (t, s, dials) => [head(t, 24), div({ padding: '32px 24px 24px' }, [title(t, s, s.name.length > 9 ? 50 : 56, 18), div({ marginTop: 24 }, food(t, s, 312, 118))]), div({ padding: '32px 24px 0' }, grid(eq(3), '28px 8px', dials ?? s.traits.map(d => dial(t, d, 88))))];
const phone = s => t => [...top(t, s), div({ padding: '24px 24px 0' }, note(t, s)), div({ padding: '64px 24px 0' }, inIt(t, s)), div({ padding: '72px 24px 32px' }, [recipe(t, s), div({ marginTop: 32 }, sure(t))])];
const desk = s => t => [head(t, 48), div({ width: 1008, margin: '0 auto', padding: '56px 0 48px' }, [title(t, s, 96, 22), div({ width: 620, margin: '32px auto 0' }, food(t, s, 620, 196)),
  grid(eq(6), 24, s.traits.map(d => dial(t, d, 112)), { marginTop: 72 }), div({ marginTop: 32 }, note(t, s)), grid(eq(2), 112, [inIt(t, s), recipe(t, s)], { marginTop: 88, alignItems: 'start' }), div({ marginTop: 56 }, sure(t))])];

/* ---------- a knob asks for more than this recipe can give ---------- */
const STUCK = { ...FOC, sub: 'leaning toward sourdough' };
const stuck = t => [...top(t, STUCK, [['Airiness', 28, 47, 'm'], ['Stretchiness', 39, 50, 'm'], ['Crispness', 53], ['Tanginess', 44, 23, 'set'], ['Richness', 49], ['Earthiness', 47, 28, 'm']].map(d => dial(t, d, 88, d[3] === 'set' ? { goal: 70 } : {}))),
  div({ padding: '40px 24px 32px' }, [h2(t, 'Tanginess stops at 44', 28), el('p', { margin: '8px 0 24px', fontSize: 17, lineHeight: 1.5 }, 'You asked for 70. There isn’t enough time to turn more sour. One of these would help.'),
    list([['Rest it cold for a day', 'Reaches 71, adds 24 h'], ['Leave out the yeast', 'Reaches 59, adds about 2 h'], ['Add some rye', 'Reaches 50, adds no time']].map(([a, b]) => line(t, [div({ padding: '12px 0' }, [div({ fontWeight: 700, lineHeight: 1.3 }, a), div({ fontSize: 16, color: t.soft, lineHeight: 1.4 }, b)]), link(t, 'Try it')]))),
    div({ marginTop: 24, textAlign: 'center' }, [link(t, 'Keep 44'), link(t, 'Undo', { marginLeft: 28 })])])];

/* ---------- all knobs ---------- */
const ALL = [['Texture', [['Airiness', 47], ['Stretchiness', 50], ['Chewiness', 56], ['Tenderness', 48], ['Moistness', 61], ['Flakiness', 8], ['Silkiness', 31], ['Thickness', 40]]], ['Outside', [['Crispness', 53], ['Browning', 45]]], ['Flavor', [['Tanginess', 23], ['Sweetness', 6], ['Richness', 49], ['Earthiness', 28], ['Smokiness', 0]]], ['Practical', [['Keeping quality', 42], ['Forgiveness', 66], ['Effort', 35]]]];
const all = t => [div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px' }, [link(t, 'Back'), '']), div({ padding: '16px 24px 40px' }, [h2(t, 'All knobs', 40, { color: t.link }),
  div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginTop: 32 }, [div({}, [div({ fontSize: 18, fontWeight: 700 }, 'Time available'), div({ fontSize: 16, color: t.soft, lineHeight: 1.4 }, 'Nothing below will go past this')]), el('span', { fontSize: 22, fontWeight: 700, whiteSpace: 'nowrap' }, '4 h 45 min')]),
  ...ALL.map(([g, ks]) => div({ marginTop: 40 }, [h2(t, g, 20, { marginBottom: 20 }), grid(eq(3), '28px 8px', ks.map(d => dial(t, d, 88)))]))])];

/* ---------- cook mode ---------- */
const tick = (t, on) => `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" style="display: block; flex: none"><circle cx="14" cy="14" r="13" fill="${on ? t.set : 'none'}" stroke="${on ? t.set : t.soft}" stroke-width="2"></circle>${on ? `<path d="M8 14.500l4 4 8-9" fill="none" stroke="${t.setInk}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"></path>` : ''}</svg>`;
const cookRow = (t, [n, now, was, on]) => line(t, [el('button', { font: 'inherit', fontSize: 20, color: t.ink, background: 'none', border: 0, padding: 0, minHeight: 60, display: 'flex', alignItems: 'center', gap: 14, flex: '1 1 0', textAlign: 'left', cursor: 'pointer' }, [tick(t, on), el('span', { color: on ? t.soft : t.ink }, n)], `aria-pressed="${!!on}"`),
  el('button', { font: 'inherit', fontSize: 20, color: t.ink, background: 'none', border: 0, padding: 0, minHeight: 60, cursor: 'pointer' }, changed(t, now, was, { textDecoration: 'underline', textDecorationThickness: '1px', textUnderlineOffset: '5px', textDecorationColor: t.soft }), `aria-label="Change ${n}, ${now}"`)], { minHeight: 60 });
const cook = (rows, msg) => t => [div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px' }, [link(t, 'Close'), el('span', { fontSize: 16, color: t.soft }, 'Step 1 of 6')]),
  div({ padding: '8px 24px 32px' }, [timeline(t, STEPS, 0, 24), el('h1', { margin: '40px 0 12px', fontSize: 56, lineHeight: 1, fontWeight: 700, letterSpacing: '-0.03em', color: t.link }, 'Mix'), el('p', { margin: '0 0 32px', fontSize: 20, lineHeight: 1.45 }, 'Wet things first, then the dry. Stir until no dry flour is left.'),
    list(rows.map(r => cookRow(t, r))), msg(t), solid(t, 'Next: rise and fold', { marginTop: 32 })])];
const hint = t => el('p', { margin: '20px 0 0', fontSize: 16, lineHeight: 1.5, color: t.soft }, 'Poured too much or too little? Tap the amount.');
const cookA = cook([['Starter', '83 g', '', 1], ['Yeast', '0.9 g', '', 1], ['Water', '305 g'], ['Bread flour', '330 g'], ['Spelt', '58 g'], ['Salt', '9 g'], ['Olive oil', '13 g']], hint);
const cookB = cook([['Starter', '83 g', '', 1], ['Yeast', '0.9 g', '', 1], ['Water', '330 g', '', 1], ['Bread flour', '359 g', '330'], ['Spelt', '63 g', '58'], ['Salt', '10 g', '9'], ['Olive oil', '14 g', '13']],
  t => div({ marginTop: 20, fontSize: 16, lineHeight: 1.5 }, ['Recipe updated for 330 g of water. Later steps too: bake 1 min longer.', div({}, link(t, 'Undo'))]));
const round = (t, l, label) => el('button', { font: 'inherit', fontSize: 28, fontWeight: 500, width: 56, height: 56, borderRadius: 28, border: 0, background: t.idle, color: t.ink, cursor: 'pointer', padding: 0, lineHeight: 1 }, l, `aria-label="${label}"`);
const option = (t, on, a, b, c) => el('button', { font: 'inherit', color: t.ink, background: 'none', textAlign: 'left', cursor: 'pointer', width: '100%', padding: '18px 0', border: 0, borderTop: `1px solid ${t.line}`, display: 'flex', gap: 14 }, [
  `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" style="display: block; flex: none"><circle cx="14" cy="14" r="${on ? 9 : 12}" fill="none" stroke="${on ? t.set : t.soft}" stroke-width="${on ? 8 : 2}"></circle></svg>`,
  el('span', { display: 'block' }, [el('span', { display: 'block', fontSize: 20, fontWeight: 700, lineHeight: 1.3 }, a), el('span', { display: 'block', fontSize: 17, lineHeight: 1.45, marginTop: 4 }, b), el('span', { display: 'block', fontSize: 16, lineHeight: 1.45, marginTop: 4, color: t.soft }, c)])], `aria-pressed="${on}"`);
const slip = t => [div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px' }, [link(t, 'Cancel'), '']), div({ padding: '24px 24px 32px' }, [
  el('h1', { margin: 0, fontSize: 32, lineHeight: 1.1, fontWeight: 700 }, 'How much water went in?'), div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '40px 0 8px' }, [round(t, '−', 'Less water'), el('span', { fontSize: 64, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em', color: t.link }, '330 g'), round(t, '+', 'More water')]),
  el('p', { margin: '0 0 48px', textAlign: 'center', fontSize: 17, color: t.soft }, '25 g more than the recipe'), h2(t, 'No problem. Pick one.', 24, { marginBottom: 16 }),
  option(t, true, 'Match it', 'Add 29&nbsp;g more bread flour, 5&nbsp;g spelt, 1&nbsp;g salt and 1&nbsp;g oil.', 'Same focaccia, a little bigger. It still fits your dish.'), option(t, false, 'Leave it', 'Change nothing else.', 'Airier and stickier, less crisp. Airiness goes from 47 to 67.'),
  solid(t, 'Update the recipe', { marginTop: 24 })])];

// [file, title, theme, draw, width, { row, x }]
export const ROWS = [['foods', 'Main screen'], ['cook', 'Cooking, and fixing a slip'], ['more', 'Out of reach, and all knobs'], ['dark', 'Dark theme']];
export const FLOW = [
  ['Calm-phone', 'Focaccia, as it opens', 'c', phone(FOC), 360, { row: 'foods', x: 0 }], ['Calm-phone-turned', 'Focaccia, airiness turned up', 'c', phone(TURNED), 360, { row: 'foods', x: 440 }],
  ['Noodles-phone', 'Egg noodles', 'c', phone(NOO), 360, { row: 'foods', x: 880 }], ['Pancakes-phone', 'Pancakes', 'c', phone(PAN), 360, { row: 'foods', x: 1320 }],
  ['Calm-desktop', 'Focaccia, desktop, airiness turned up', 'c', desk(TURNED), 1280, { row: 'foods', x: 1760 }], ['Noodles-desktop', 'Egg noodles, desktop', 'c', desk(NOO), 1280, { row: 'foods', x: 3120 }],
  ['Cook', '1. Cook mode', 'c', cookA, 360, { row: 'cook', x: 0 }], ['Cook-slip', '2. Too much water went in', 'c', slip, 360, { row: 'cook', x: 440 }], ['Cook-fixed', '3. The rest has adjusted', 'c', cookB, 360, { row: 'cook', x: 880 }],
  ['Stuck', 'A knob that can’t go further', 'c', stuck, 360, { row: 'more', x: 0 }], ['All-knobs', 'More knobs', 'c', all, 360, { row: 'more', x: 440 }],
  ['Dark-phone', 'Dark, airiness turned up', 'night', phone(TURNED), 360, { row: 'dark', x: 0 }], ['Dark-slip', 'Dark, fixing a slip', 'night', slip, 360, { row: 'dark', x: 440 }], ['Dark-desktop', 'Dark, pancakes on desktop', 'night', desk(PAN), 1280, { row: 'dark', x: 880 }]];
