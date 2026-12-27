// Writes the main-screen mockups (A, B, C and the calm flow) into design/project/.
// Numbers come from the focaccia prototype's model: airiness turned from 47 to 66.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const out = new URL('./project/', import.meta.url);

const T = {
  a: { font: 'Schibsted Grotesk', ink: '#1d2326', soft: '#5a6468', line: '#dfe3e4', set: '#d93a22', setInk: '#fff', moved: '#9fd6f5', idle: '#f1e4cd', birch: '#ecdcc0',
       work: '#f7cf4d', rise: '#9ad4b0', cook: '#f59a4c', cool: '#d5dbde' },
  b: { font: 'Hanken Grotesk', ink: '#17302a', soft: '#53665f', line: '#dbe3df', set: '#0f5b4a', setInk: '#fff', moved: '#ffc23d', idle: '#ffffff', birch: '#e9d7b6',
       work: '#f6aebd', rise: '#a5d3ee', cook: '#f2805f', cool: '#d6dddb' },
  c: { font: 'Familjen Grotesk', ink: '#141a3a', soft: '#555b78', line: '#dcdfea', set: '#1f3fd1', setInk: '#fff', moved: '#ff8b78', idle: '#eef0f7', birch: '#eedfc4',
       work: '#ffd84d', rise: '#93dfc4', cook: '#ffa647', cool: '#d8dbe6' },
};

const TRAITS = [['Airiness', 66, 47, 'set'], ['Stretchiness', 62, 50, 'moved'], ['Crispness', 50, 53, 'moved'], ['Tanginess', 23, 23, ''], ['Richness', 49, 49, ''], ['Earthiness', 25, 28, 'moved']];
const ING = [['flour', 'Bread flour', '341 g', '330'], ['spelt', 'Spelt', '38 g', '58'], ['water', 'Water', '318 g', '305'], ['starter', 'Starter', '81 g'], ['oil', 'Olive oil', '60 g'], ['salt', 'Salt', '9 g'], ['yeast', 'Yeast', '0.9 g']];
const OFF = [['milk', 'Milk'], ['egg', 'Eggs'], ['butter', 'Butter'], ['sugar', 'Sugar'], ['herb', 'Herbs']];
const HOW = [['Fold', '3 times'], ['Bake', '425°F'], ['Hot stone', '3 min']];
const STEPS = [
  ['Mix', '10 min', 10, 'work', 'Stir <b>81 g</b> starter and <b>0.9 g</b> yeast into <b>318 g</b> lukewarm water. Add <b>341 g</b> bread flour, <b>38 g</b> spelt, <b>9 g</b> salt and <b>13 g</b> olive oil.'],
  ['Rise and fold', '2 to 2½ h', 130, 'rise', 'Cover. Stretch and fold <b>3 times</b> in the first hour, then leave it until puffy.'],
  ['Rise in the dish', '1¼ to 1½ h', 85, 'rise', 'Oil the dish with <b>32 g</b> olive oil and tip in the dough. It’s ready when it jiggles. Heat the oven and stone to <b>425°F</b> for the last 45 min.'],
  ['Bake', '28 to 36 min', 32, 'cook', 'Dimple, then top with <b>15 g</b> olive oil and <b>1 tsp</b> flaky salt. Bake on the rack above the stone until deep gold, <b>200 to 205°F</b> inside.'],
  ['Crisp', '3 min', 3, 'work', 'Take the bread out of the dish. Slide the bread alone onto the hot stone.'],
  ['Cool', '15 min', 15, 'cool', 'Leave it on a wire rack so the bottom stays crisp.'],
];

const css = o => Object.entries(o).map(([k, v]) => `${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}: ${typeof v === 'number' && !/^(flex|opacity|lineHeight|fontWeight|zIndex)$/.test(k) ? v + 'px' : v}`).join('; ');
const el = (tag, st, kids = '', attr = '') => `<${tag}${attr ? ' ' + attr : ''} style="${css(st)}">${[].concat(kids).join('\n')}</${tag}>`;
const div = (st, kids, attr) => el('div', st, kids, attr);
const n1 = x => +x.toFixed(1);

/* ---------- dial: flat disc, one notch, small tick where it started ---------- */
function dial(t, [name, v, was, st], size, { ring = false, num = 28 } = {}) {
  const pt = (x, r) => { const a = (135 + 2.7 * x) * Math.PI / 180; return [n1(50 + r * Math.cos(a)), n1(50 + r * Math.sin(a))]; };
  const seg = (x, r1, r2, c, w) => { const [a, b] = pt(x, r1), [d, e] = pt(x, r2); return `<path d="M${a} ${b}L${d} ${e}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"></path>`; };
  const fill = st === 'set' ? t.set : st === 'moved' ? t.moved : t.idle, on = st === 'set' ? t.setInk : t.ink;
  const [x0, y0] = pt(0, 38), [x1, y1] = pt(v, 38);
  const body = ring
    ? `<circle cx="50" cy="50" r="39" fill="#fff" stroke="${t.ink}" stroke-width="2"></circle><path d="M50 50L${x0} ${y0}A38 38 0 ${v > 66.6 ? 1 : 0} 1 ${x1} ${y1}Z" fill="${st ? fill : t.birch}"></path><circle cx="50" cy="50" r="22" fill="#fff"></circle>${seg(v, 23, 38, t.ink, 4)}`
    : `<circle cx="50" cy="50" r="40" fill="${fill}"></circle>${seg(v, 27, 36, on, 5)}`;
  const start = st ? seg(was, 44, 49, t.ink, 2.5) : '';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="display: block"><circle cx="${pt(0, 46)[0]}" cy="${pt(0, 46)[1]}" r="1.6" fill="${t.soft}"></circle><circle cx="${pt(100, 46)[0]}" cy="${pt(100, 46)[1]}" r="1.6" fill="${t.soft}"></circle>${body}${start}<text x="50" y="${50 + num * .35}" text-anchor="middle" font-size="${num}" font-weight="700" fill="${ring ? t.ink : on}">${v}</text></svg>`;
}
const knob = (t, d, size, o = {}) => el('button', { border: 0, background: 'none', padding: 0, font: 'inherit', color: t.ink, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }, [
  dial(t, d, size, o), el('span', { fontSize: o.label ?? 15, fontWeight: 600, lineHeight: 1.2 }, d[0]),
  el('span', { fontSize: 14, lineHeight: 1.3, color: t.soft, minHeight: 18 }, d[3] ? `was ${d[2]}` : '')], `aria-label="${d[0]}, ${d[1]} of 100"`);

/* ---------- the food: one abstract slab ---------- */
function slab(t, w, h, { n = 6, air = .66, herbs = true, crust = '#d98a35', base = '#a9581f', crumb = '#fbe6b6', hole = '#f0c983', oil = '#f7cf4d', count = 46, sprigs = 9 } = {}) {
  const top = h * .2, sp = w / n, dr = sp * .17, r = h * .12;
  const outline = (i, dy, b, k) => { let p = `M${i} ${b}V${top + r + dy}Q${i} ${top + dy} ${i + r} ${top + dy}`; for (let q = 0; q < n; q++) { const x = sp * (q + .5); p += `H${n1(x - dr * k)}a${n1(dr * k)} ${n1(dr * k)} 0 0 0 ${n1(2 * dr * k)} 0`; } return p + `H${w - i - r}Q${w - i} ${top + dy} ${w - i} ${top + r + dy}V${b}Z`; };
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; const holes = [];
  for (let i = 0; i < 900 && holes.length < count; i++) { const big = holes.length < 9, a = (big ? h * .075 : h * .018) + rnd() * h * (big ? .07 : .035) * (.4 + air), x = h * .1 + a * 1.2 + rnd() * (w - h * .2 - a * 2.4), y = top + h * .2 + rnd() * (h * .5), near = Math.abs(((x / sp) % 1) - .5) * sp;
    if (near < dr * 1.25 + a && y < top + dr + a + h * .12) continue; if (y + a > h * .9 || y - a < top + h * .1) continue;
    if (holes.some(o => Math.hypot(o[0] - x, o[1] - y) < (o[2] + a) * 1.3)) continue; holes.push([x, y, a]); }
  const sprig = x => { const y = top; return `<g transform="rotate(62 ${n1(x)} ${n1(y)}) translate(${n1(-h * .06)} ${n1(h * .06)})"><path d="M${n1(x)} ${n1(y)}V${n1(y - h * .17)}" stroke="#2f7d4f" stroke-width="${n1(h * .018)}"></path>` + [0, 1, 2].map(i => `<path d="M${n1(x)} ${n1(y - h * (.05 + i * .045))}q${(i % 2 ? -1 : 1) * n1(h * .035)} ${n1(-h * .06)} ${(i % 2 ? -1 : 1) * n1(h * .09)} ${n1(-h * .05)}q${(i % 2 ? 1 : -1) * n1(h * .02)} ${n1(h * .06)} ${(i % 2 ? 1 : -1) * n1(h * .09)} ${n1(h * .05)}Z" fill="#2f7d4f"></path>`).join('') + '</g>'; };
  return `<path d="${outline(0, 0, h, 1)}" fill="${crust}"></path><path d="M0 ${n1(h * .93)}H${w}V${h}H0Z" fill="${base}"></path><path d="${outline(h * .06, h * .065, h * .93, 1)}" fill="${crumb}"></path>`
    + holes.map(o => `<ellipse cx="${n1(o[0])}" cy="${n1(o[1])}" rx="${n1(o[2] * 1.2)}" ry="${n1(o[2])}" fill="${hole}"></ellipse>`).join('')
    + Array.from({ length: n }, (_, q) => { const x = sp * (q + .5), k = dr; return `<path d="M${n1(x - k)} ${n1(top)}a${n1(k)} ${n1(k)} 0 0 0 ${n1(2 * k)} 0Z" fill="${oil}"></path>`; }).join('')
    + (herbs ? Array.from({ length: n - 1 }, (_, q) => q % 2 || q / 2 >= sprigs ? '' : sprig(sp * (q + 1))).join('') : '');
}
const pic = (vw, vh, inner, st = {}) => `<svg viewBox="0 0 ${vw} ${vh}" role="img" aria-label="Focaccia cut through: tall, open crumb with a golden crust" style="${css({ display: 'block', width: '100%', height: 'auto', ...st })}">${inner}</svg>`;

/* ---------- ingredient shapes, standing on y=80 ---------- */
const SH = {
  flour: c => [`<rect x="8" y="20" width="44" height="60" rx="3" fill="${c('#f0dfbf')}"></rect>`, `<rect x="13" y="9" width="34" height="8" fill="${c('#c99a5b')}"></rect>`],
  spelt: c => [`<rect x="12" y="36" width="36" height="44" rx="3" fill="${c('#c98f4e')}"></rect>`, `<rect x="16" y="26" width="28" height="7" fill="${c('#8a5a2b')}"></rect>`],
  water: c => [`<path d="M12 22H48L43 80H17Z" fill="${c('#c9e8f7')}"></path>`, `<path d="M13.900000 44H46.100000L43 80H17Z" fill="${c('#7fc4e8')}"></path>`],
  starter: c => [`<rect x="11" y="30" width="38" height="50" rx="6" fill="${c('#f7e3ae')}"></rect>`, `<circle cx="23" cy="62" r="5" fill="${c('#e5b84e')}"></circle><circle cx="36" cy="52" r="6.500000" fill="${c('#e5b84e')}"></circle><circle cx="37" cy="69" r="3.500000" fill="${c('#e5b84e')}"></circle>`],
  oil: c => [`<rect x="17" y="34" width="26" height="46" rx="3" fill="${c('#b3bd3c')}"></rect>`, `<rect x="25" y="12" width="10" height="22" fill="${c('#7f8a22')}"></rect>`],
  salt: c => [`<rect x="16" y="54" width="28" height="26" fill="${c('#cfd8dc')}"></rect>`, `<path d="M16 52a14 14 0 0 1 28 0Z" fill="${c('#8fa0a8')}"></path>`],
  yeast: c => [`<rect x="16" y="48" width="28" height="32" fill="${c('#f2a07f')}"></rect>`, `<rect x="16" y="48" width="28" height="9" fill="${c('#c9583a')}"></rect>`],
  milk: c => [`<path d="M14 38L30 18L46 38V80H14Z" fill="${c('#fff')}"></path>`], egg: c => [`<ellipse cx="30" cy="59" rx="17" ry="21" fill="${c('#fff')}"></ellipse>`],
  butter: c => [`<rect x="6" y="54" width="48" height="26" fill="${c('#fff')}"></rect>`], sugar: c => [`<rect x="8" y="58" width="21" height="22" fill="${c('#fff')}"></rect><rect x="31" y="58" width="21" height="22" fill="${c('#fff')}"></rect>`],
  herb: c => [`<path d="M30 80V30M30 64q16-2 16-18q-16 2-16 18M30 52q-16-2-16-18q16 2 16 18" fill="${c('#fff')}"></path>`],
};
const shape = (t, id, h, on = true) => `<svg viewBox="0 0 60 82" height="${h}" width="${n1(h * 60 / 82)}" aria-hidden="true" style="display: block; flex: none"${on ? '' : ` stroke="${t.soft}" stroke-width="1.800000" stroke-linejoin="round"`}>${SH[id](on ? x => x : () => 'none').join('').replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1')}</svg>`;

/* ---------- shared parts ---------- */
const btn = (t, label, st = {}) => el('button', { font: 'inherit', fontSize: 16, fontWeight: 600, color: t.ink, background: 'none', border: 0, minHeight: 44, padding: '0 10px', cursor: 'pointer', whiteSpace: 'nowrap', ...st }, label);
const top = (t, pad) => div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `10px ${pad}px` }, [
  el('span', { fontSize: 20, fontWeight: 700 }, 'MetaBread'), div({ display: 'flex', marginRight: -10 }, [btn(t, 'Find'), btn(t, 'Pantry'), btn(t, 'Saved')])]);
const key = t => div({ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', fontSize: 15, alignItems: 'center' }, [['You turned', t.set], ['Moved with it', t.moved]].map(([l, c]) => el('span', { display: 'inline-flex', alignItems: 'center', gap: 7 }, [el('span', { width: 14, height: 14, borderRadius: 7, background: c }), l])));
const undo = (t, st) => div({ display: 'flex', gap: 8, flexWrap: 'wrap', ...st }, ['Undo', 'Surprise me', 'More knobs'].map(l => btn(t, l, { border: `2px solid ${t.ink}`, borderRadius: 22, padding: '0 16px' })));
const h2 = (t, s, size = 26, st = {}) => el('h2', { margin: 0, fontSize: size, lineHeight: 1.1, fontWeight: 700, ...st }, s);
const tot = STEPS.reduce((a, s) => a + Math.sqrt(s[2]), 0);
const pale = c => c + '80';
const bar = (t, h = 44) => div({ display: 'flex', gap: 3 }, STEPS.map((s, i) => div({ flex: `${n1(Math.sqrt(s[2]) / tot * 100)} 1 0`, minWidth: 20, height: h, background: ['work'].includes(s[3]) ? t[s[3]] : pale(t[s[3]]), borderTop: `5px solid ${t[s[3]]}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700 }, String(i + 1))), 'role="img" aria-label="Timeline: mix 10 min, rise 2 h 10 min, rise in the dish 1 h 25 min, bake 32 min, crisp 3 min, cool 15 min"');
const when = (t, big = 26) => div({ display: 'flex', flexDirection: 'column', gap: 2 }, [
  el('span', { fontSize: big, fontWeight: 700, lineHeight: 1.15 }, 'Start 1:25 PM, eat 6:00 PM'), el('span', { fontSize: 16, color: t.soft }, '4 h 35 min, about 25 min hands-on')]);
const steps = (t, gap = 20) => el('ol', { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap }, STEPS.map((s, i) => el('li', { display: 'grid', gridTemplateColumns: '36px minmax(0, 1fr)', gap: 14 }, [
  el('span', { width: 36, height: 36, background: t[s[3]], display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }, String(i + 1)),
  div({}, [div({ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', paddingTop: 5 }, [el('h3', { margin: 0, fontSize: 18, fontWeight: 700 }, s[0]), el('span', { fontSize: 16, whiteSpace: 'nowrap' }, s[1])]), el('p', { margin: '4px 0 0', fontSize: 16, lineHeight: 1.5 }, s[4].replace(/(\d) (g|tsp|times)</g, '$1&nbsp;$2<'))])])));
const amt = (t, [, , now, was], size) => el('span', { display: 'inline-flex', alignItems: 'baseline', gap: 8, whiteSpace: 'nowrap' }, [was ? el('span', { fontSize: 15, color: t.soft }, `${was} →`) : '', el('span', { fontSize: size, fontWeight: 700, padding: '1px 7px', marginRight: -7, background: was ? t.moved : 'none' }, now)]);
const rows = (t, { size = 22, icons = 34 } = {}) => el('ul', { listStyle: 'none', margin: 0, padding: 0 }, ING.map(g => el('li', { display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, borderTop: `1px solid ${t.line}` }, [icons ? shape(t, g[0], icons) : '', el('span', { flex: '1 1 0', fontSize: 17, fontWeight: 500 }, g[1]), amt(t, g, size)])));
const how = t => el('ul', { listStyle: 'none', margin: 0, padding: 0 }, HOW.map(g => el('li', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, borderTop: `1px solid ${t.line}`, fontSize: 17 }, [el('span', { fontWeight: 500 }, g[0]), el('span', { fontWeight: 700 }, g[1])])));
const add = (t, l = 'Add an ingredient or technique') => btn(t, `+ ${l}`, { border: `2px solid ${t.ink}`, borderRadius: 22, padding: '0 16px', alignSelf: 'flex-start' });
const sure = t => el('a', { color: t.ink, fontSize: 16, fontWeight: 600, minHeight: 44, display: 'inline-flex', alignItems: 'center' }, 'How sure is this?', 'href="#sure"');
const grid = (cols, gap, kids, st = {}) => div({ display: 'grid', gridTemplateColumns: cols, gap, ...st }, kids);
const eq = n => `repeat(${n}, minmax(0, 1fr))`;
const col = (gap, kids, st = {}) => div({ display: 'flex', flexDirection: 'column', gap, ...st }, kids);
const why = 'Airier: more water, less spelt.';

/* ---------- A. Worktop ---------- */
function sceneA(t, vw, vh, w, h, lampX, lampR) {
  const y = vh - 14, x = (vw - w) / 2;
  return pic(vw, vh, `<path d="M${lampX} 0V${vh * .2}" stroke="${t.ink}" stroke-width="2"></path><path d="M${lampX - lampR} ${vh * .2 + lampR}a${lampR} ${lampR} 0 0 1 ${2 * lampR} 0Z" fill="${t.work}"></path><g transform="translate(${x} ${y - h})">${slab(t, w, h)}</g><rect x="0" y="${y}" width="${vw}" height="14" fill="${t.birch}"></rect>`);
}
const nameA = (t, s1, s2) => div({}, [el('h1', { margin: 0, fontSize: s1, lineHeight: 1.05, fontWeight: 700 }, 'Close to focaccia'), el('p', { margin: '6px 0 0', fontSize: s2, color: t.soft }, 'drifting toward ciabatta')]);
function aPhone(t) {
  return [top(t, 16), div({ padding: '8px 16px 0' }, nameA(t, 34, 18)), sceneA(t, 360, 206, 304, 104, 288, 30),
    col(20, [grid(eq(3), '14px 8px', TRAITS.map(d => knob(t, d, 98))), div({ fontSize: 17, fontWeight: 600 }, why), key(t), undo(t)], { padding: '22px 16px 32px' }),
    col(12, [h2(t, 'In the dough'), rows(t), h2(t, 'How it’s made', 20, { marginTop: 12 }), how(t), add(t, 'Add something')], { padding: '0 16px 36px' }),
    col(18, [h2(t, 'Recipe'), when(t, 24), bar(t), steps(t), sure(t)], { padding: '0 16px 32px' })];
}
function aDesk(t) {
  return [top(t, 48), grid('minmax(0, 1fr) 432px', 56, [
    col(28, [nameA(t, 52, 22), sceneA(t, 712, 270, 560, 160, 624, 46), grid(eq(6), 8, TRAITS.map(d => knob(t, d, 108))),
      div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap' }, [col(6, [div({ fontSize: 18, fontWeight: 600 }, why), key(t)]), undo(t)]),
      grid('minmax(0, 1.5fr) minmax(0, 1fr)', 40, [col(12, [h2(t, 'In the dough'), rows(t)]), col(12, [h2(t, 'How it’s made'), how(t), add(t, 'Add something')])], { marginTop: 12 })]),
    col(20, [h2(t, 'Recipe', 32), when(t), bar(t, 52), steps(t), sure(t)])], { padding: '20px 48px 48px' })];
}

/* ---------- B. Shelf ---------- */
const item = (t, g, h, on, fs) => el('button', { border: 0, background: 'none', padding: 0, font: 'inherit', color: on ? t.ink : t.soft, display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }, [
  shape(t, g[0], h, on), div({ height: 8, background: t.birch, alignSelf: 'stretch' }, ''),
  el('span', { fontSize: fs, fontWeight: 600, lineHeight: 1.2, paddingTop: 8 }, g[1]),
  on ? el('span', { fontSize: fs + 3, fontWeight: 700, lineHeight: 1.3, padding: '0 6px', background: g[3] ? t.moved : 'none' }, g[2]) : el('span', { fontSize: fs, lineHeight: 1.5 }, 'Add'),
  g[3] ? el('span', { fontSize: 14, color: t.soft, lineHeight: 1.4 }, `was ${g[3]}`) : ''], `aria-pressed="${on}"`);
const shelf = (t, cols, h, fs, rowGap) => grid(eq(cols), `${rowGap}px 0`, [...ING.map(g => item(t, g, h, true, fs)), ...OFF.map(g => item(t, g, h, false, fs))], { alignItems: 'start' });
const nameB = (t, s) => el('h1', { margin: 0, fontSize: s, lineHeight: 1.08, fontWeight: 700, textWrap: 'balance' }, 'Close to focaccia, drifting toward ciabatta');
const foodB = (t, vw, w, h) => pic(vw, h + 10, `<g transform="translate(${(vw - w) / 2} 0)">${slab(t, w, h)}</g><rect x="0" y="${h}" width="${vw}" height="10" fill="${t.birch}"></rect>`);
const howB = t => div({ display: 'flex', flexWrap: 'wrap', gap: 8 }, [...HOW.map(g => btn(t, `${g[0]} <b>${g[1]}</b>`, { background: t.birch, borderRadius: 4, padding: '0 14px' })), btn(t, '+ Technique', { border: `2px solid ${t.ink}`, borderRadius: 4, padding: '0 14px' })]);
function bPhone(t) {
  return [top(t, 16), col(16, [nameB(t, 28), foodB(t, 328, 300, 104)], { padding: '6px 16px 0' }),
    col(18, [grid(eq(3), '14px 8px', TRAITS.map(d => knob(t, d, 98, { ring: true, num: 25 }))), div({ fontSize: 17, fontWeight: 600 }, why), key(t), undo(t)], { padding: '24px 16px 32px' }),
    col(18, [h2(t, 'On the shelf'), shelf(t, 4, 70, 14, 20), howB(t)], { padding: '0 16px 36px' }),
    col(18, [h2(t, 'Recipe'), when(t, 24), bar(t), steps(t), sure(t)], { padding: '0 16px 32px' })];
}
function bDesk(t) {
  return [top(t, 48), div({ padding: '24px 48px 0' }, shelf(t, 12, 104, 15, 0)),
    grid('minmax(0, 1fr) 456px', 64, [
      col(26, [nameB(t, 40), foodB(t, 664, 580, 166), grid(eq(6), 6, TRAITS.map(d => knob(t, d, 104, { ring: true, num: 25 }))),
        div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap' }, [col(6, [div({ fontSize: 18, fontWeight: 600 }, why), key(t)]), undo(t)]), h2(t, 'How it’s made', 22, { marginTop: 8 }), howB(t)]),
      col(20, [h2(t, 'Recipe', 32), when(t), bar(t, 52), steps(t), sure(t)])], { padding: '44px 48px 48px' })];
}

/* ---------- C. Cut paper ---------- */
const bigNums = (t, cols, size) => grid(eq(cols), '22px 20px', ING.map(g => div({ borderTop: `3px solid ${t.ink}`, paddingTop: 8 }, [el('div', { fontSize: 16, fontWeight: 500 }, g[1]), el('div', { fontSize: size, fontWeight: 700, lineHeight: 1.15, display: 'inline-block', padding: g[3] ? '0 6px' : 0, background: g[3] ? t.moved : 'none' }, g[2]), g[3] ? el('div', { fontSize: 15, color: t.soft }, `was ${g[3]} g`) : ''])));
const chipsC = t => div({ display: 'flex', flexWrap: 'wrap', gap: '6px 22px', fontSize: 18 }, HOW.map(g => el('span', {}, `${g[0]} <b>${g[1]}</b>`)));
const C = { crust: '#f0a23a', base: '#b65a1c', crumb: '#ffeab8', hole: '#fff', oil: '#ffd84d' };
function cPhone(t) {
  return [top(t, 16), div({ padding: '4px 16px 0' }, [el('h1', { margin: 0, fontSize: 66, lineHeight: .95, fontWeight: 700, letterSpacing: '-0.03em', color: t.set }, 'Focaccia'), el('p', { margin: '8px 0 0', fontSize: 19, fontWeight: 500 }, 'nearly, drifting toward ciabatta')]),
    pic(360, 190, `<g transform="translate(-34 0)">${slab(t, 460, 190, { n: 5, ...C })}</g>`),
    col(20, [grid(eq(2), '16px 8px', TRAITS.map(d => knob(t, d, 142, { num: 34, label: 18 }))), div({ fontSize: 19, fontWeight: 600 }, why), key(t), undo(t)], { padding: '24px 16px 36px' }),
    col(20, [h2(t, 'In the dough', 34), bigNums(t, 2, 38), chipsC(t), add(t, 'Add something')], { padding: '0 16px 40px' }),
    col(18, [h2(t, 'Recipe', 34), when(t, 24), bar(t, 56), steps(t), sure(t)], { padding: '0 16px 32px' })];
}
function cDesk(t) {
  const side = (a) => col(10, a.map(d => knob(t, d, 142, { num: 34, label: 18 })), { alignItems: 'center' });
  return [top(t, 48),
    grid('168px minmax(0, 1fr) 168px', 32, [side(TRAITS.slice(0, 3)),
      col(18, [div({ textAlign: 'center' }, [el('h1', { margin: 0, fontSize: 132, lineHeight: .9, fontWeight: 700, letterSpacing: '-0.04em', color: t.set }, 'Focaccia'), el('p', { margin: '16px 0 0', fontSize: 24, fontWeight: 500 }, 'nearly, drifting toward ciabatta')]), pic(784, 270, slab(t, 784, 270, { n: 6, ...C })),
        div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }, [col(6, [div({ fontSize: 19, fontWeight: 600 }, why), key(t)]), undo(t)])]), side(TRAITS.slice(3))], { padding: '16px 48px 0', alignItems: 'center' }),
    grid('minmax(0, 1fr) 520px', 72, [col(26, [h2(t, 'In the dough', 44), bigNums(t, 4, 40), chipsC(t), add(t, 'Add something')]), col(20, [h2(t, 'Recipe', 44), when(t), bar(t, 64), steps(t), sure(t)])], { padding: '64px 48px 48px' })];
}

/* ---------- D. Calm flow: C's colors, one idea per section, one spacing scale (8, 16, 32, section gap) ---------- */
const REST = { turned: false, traits: [['Airiness', 47], ['Stretchiness', 50], ['Crispness', 53], ['Tanginess', 23], ['Richness', 49], ['Earthiness', 28]],
  ing: [['Bread flour', '330 g'], ['Spelt', '58 g'], ['Water', '305 g'], ['Starter', '83 g'], ['Olive oil', '60 g'], ['Salt', '9 g'], ['Yeast', '0.9 g']],
  mix: 'Stir <b>83 g</b> starter and <b>0.9 g</b> yeast into <b>305 g</b> lukewarm water. Add <b>330 g</b> bread flour, <b>58 g</b> spelt, <b>9 g</b> salt and <b>13 g</b> olive oil.' };
const TURNED = { turned: true, traits: TRAITS, ing: ING.map(g => g.slice(1)), mix: STEPS[0][4] };
const nb = x => x.replace(/(\d) (g|tsp|times)</g, '$1&nbsp;$2<');
function calmDial(t, [name, v, was = v, st = ''], size) {
  const pt = (x, r) => { const a = (135 + 2.7 * x) * Math.PI / 180; return `${n1(50 + r * Math.cos(a))} ${n1(50 + r * Math.sin(a))}`; };
  const on = st === 'set', lo = Math.min(v, was), hi = Math.max(v, was);
  const trail = st ? `<path d="M${pt(lo, 46)}A46 46 0 0 1 ${pt(hi, 46)}" fill="none" stroke="${on ? t.set : '#f2604a'}" stroke-width="4" stroke-linecap="round"></path>` : '';
  return el('button', { border: 0, background: 'none', padding: 0, font: 'inherit', color: t.ink, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }, [
    `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="display: block"><circle cx="50" cy="50" r="40" fill="${on ? t.set : t.idle}"></circle>${trail}<path d="M${pt(v, 29)}L${pt(v, 35)}" stroke="${on ? '#fff' : t.ink}" stroke-width="4" stroke-linecap="round"></path><text x="50" y="59.5" text-anchor="middle" font-size="27" font-weight="600" fill="${on ? '#fff' : t.ink}">${v}</text></svg>`,
    el('span', { fontSize: 16, fontWeight: 500, lineHeight: 1.2 }, name)], `aria-label="${name}, ${v} of 100${st ? `, was ${was}` : ''}"`);
}
const link = (t, l, st = {}) => btn(t, l, { color: t.set, padding: 0, ...st });
const headD = (t, pad) => div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `12px ${pad}px` }, [el('span', { fontSize: 18, fontWeight: 700 }, 'MetaBread'), div({ display: 'flex', gap: 24 }, [btn(t, 'Find', { padding: 0 }), btn(t, 'Saved', { padding: 0 })])]);
const titleD = (t, s, size, sub) => div({ textAlign: 'center' }, [el('h1', { margin: 0, fontSize: size, lineHeight: 1, fontWeight: 700, letterSpacing: '-0.03em', color: t.set }, 'Focaccia'), el('p', { margin: '12px 0 0', fontSize: sub, lineHeight: 1.3, color: t.soft }, s.turned ? 'drifting toward ciabatta' : 'golden, dimpled, soft inside')]);
const loafD = (t, s, w, h) => pic(w, h, slab(t, w, h, { n: 4, count: s.turned ? 24 : 18, air: s.turned ? .66 : .3, sprigs: 1, ...C }));
const noteD = (t, s) => div({ textAlign: 'center' }, [el('p', { margin: '0 0 4px', fontSize: 17, lineHeight: 1.4, color: s.turned ? t.ink : t.soft }, s.turned ? 'More water, less spelt' : 'Drag a knob sideways'),
  div({ display: 'flex', justifyContent: 'center', gap: 28 }, [...(s.turned ? ['Undo'] : []), 'More knobs', 'Surprise me'].map(l => link(t, l)))]);
const headingD = (s, extra = '') => div({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, marginBottom: 16 }, [h2(null, s, 28), extra]);
const lineD = (t, kids, attr = '') => el('li', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 56, borderTop: `1px solid ${t.line}`, fontSize: 18 }, kids, attr);
const inD = (t, s) => div({}, [headingD('What’s in it', link(t, '+ Add')), el('ul', { listStyle: 'none', margin: 0, padding: 0 }, [
  ...s.ing.map(([n, now, was]) => lineD(t, [el('span', {}, n), el('span', { display: 'inline-flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap' }, [was ? el('span', { fontSize: 16, color: t.soft }, `was ${was}`) : '', was ? el('span', { width: 8, height: 8, borderRadius: 4, background: '#f2604a' }, '') : '', el('span', { fontWeight: 700, minWidth: 56, textAlign: 'right' }, now)])])),
  lineD(t, [el('span', {}, 'Technique'), el('span', { color: t.soft, fontSize: 16 }, 'Fold, bake, hot stone')])])]);
const recipeD = (t, s) => div({}, [headingD('Recipe', link(t, 'Open all steps')),
  div({ fontSize: 18, fontWeight: 700, lineHeight: 1.4 }, 'Start 1:25 PM, eat 6:00 PM'), div({ fontSize: 16, color: t.soft, lineHeight: 1.4, marginBottom: 16 }, '4 h 35 min, about 25 min hands-on'),
  div({ display: 'flex', gap: 2, marginBottom: 24 }, STEPS.map((x, i) => div({ flex: `${n1(Math.sqrt(x[2]) / tot * 100)} 1 0`, minWidth: 20, height: 32, background: x[3] === 'work' ? t.work : t[x[3]] + '99', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 600 }, String(i + 1))), 'role="img" aria-label="Timeline of the six steps below"'),
  el('ol', { listStyle: 'none', margin: 0, padding: 0 }, STEPS.map((x, i) => el('li', { borderTop: `1px solid ${t.line}` }, [
    el('button', { font: 'inherit', fontSize: 18, color: t.ink, background: 'none', border: 0, padding: 0, width: '100%', minHeight: 56, display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left', cursor: 'pointer' }, [el('span', { width: 16, color: t.soft }, String(i + 1)), el('span', { flex: '1 1 0', fontWeight: i ? 400 : 700 }, x[0]), el('span', { fontSize: 16, color: t.soft, whiteSpace: 'nowrap' }, x[1])], `aria-expanded="${!i}"`),
    i ? '' : el('p', { margin: '0 0 20px 32px', fontSize: 17, lineHeight: 1.55 }, nb(s.mix))]))),
  btn(t, 'Start cooking', { background: t.set, color: '#fff', borderRadius: 26, minHeight: 52, padding: '0 28px', fontSize: 17, marginTop: 24, width: '100%' })]);
const sureD = t => div({ textAlign: 'center' }, el('a', { color: t.soft, fontSize: 16, display: 'inline-flex', minHeight: 44, alignItems: 'center' }, 'How sure is this?', 'href="#sure"'));
const dPhone = s => t => [headD(t, 24), div({ padding: '32px 24px 24px' }, [titleD(t, s, 56, 18), div({ marginTop: 24 }, loafD(t, s, 312, 118))]),
  div({ padding: '32px 24px 0' }, [grid(eq(3), '28px 8px', s.traits.map(d => calmDial(t, d, 88))), div({ marginTop: 24 }, noteD(t, s))]),
  div({ padding: '64px 24px 0' }, inD(t, s)), div({ padding: '72px 24px 32px' }, [recipeD(t, s), div({ marginTop: 32 }, sureD(t))])];
const dDesk = s => t => [headD(t, 48), div({ width: 1008, margin: '0 auto', padding: '56px 0 48px' }, [
  titleD(t, s, 96, 22), div({ width: 620, margin: '32px auto 0' }, loafD(t, s, 620, 196)),
  grid(eq(6), 24, s.traits.map(d => calmDial(t, d, 112)), { marginTop: 72 }), div({ marginTop: 32 }, noteD(t, s)),
  grid(eq(2), 112, [inD(t, s), recipeD(t, s)], { marginTop: 88, alignItems: 'start' }), div({ marginTop: 56 }, sureD(t))])];

const CALM = [['Calm-phone', 'Calm flow, phone, as it opens', 'c', dPhone(REST), 360, 0], ['Calm-phone-turned', 'Calm flow, phone, airiness turned up', 'c', dPhone(TURNED), 360, 440], ['Calm-desktop', 'Calm flow, desktop, airiness turned up', 'c', dDesk(TURNED), 1280, 880]];
const BOARDS = [
  ['Main', 'A. Worktop, phone', 'a', aPhone, 360], ['A-desktop', 'A. Worktop, desktop', 'a', aDesk, 1280],
  ['B-phone', 'B. Shelf, phone', 'b', bPhone, 360], ['B-desktop', 'B. Shelf, desktop', 'b', bDesk, 1280],
  ['C-phone', 'C. Cut paper, phone', 'c', cPhone, 360], ['C-desktop', 'C. Cut paper, desktop', 'c', cDesk, 1280]];
const hFile = new URL('./heights.json', import.meta.url), H = existsSync(hFile) ? JSON.parse(readFileSync(hFile)) : {};
const boards = {}, notes = {}; let y = 0;
[...BOARDS, ...CALM].forEach(([f, title, k, fn, w, cx], i) => {
  const t = T[k], h = H[f] ?? 1600;
  writeFileSync(new URL(f + '.dc.html', out), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${t.font.replace(/ /g, '+')}:wght@400;500;600;700&display=swap">
<style>
body{margin:0}
a{color:${t.ink}}a:hover{color:${t.set}}
</style>
</helmet>
${div({ width: w, minHeight: h, boxSizing: 'border-box', background: '#ffffff', color: t.ink, fontFamily: `'${t.font}', system-ui, sans-serif` }, fn(t), 'data-root="1"')}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`);
  if (cx !== undefined) { boards[f + '.dc.html'] = { x: cx, y: -Math.max(...CALM.map(c => H[c[0]] ?? 1600)) - 480, w, h, title }; return; }
  boards[f + '.dc.html'] = { x: i % 2 ? 440 : 0, y, w, h, title };
  if (i % 2 === 0) notes['t' + k] = { x: 0, y: y - 240, text: title.split(',')[0], kind: 'title1', maxW: 1720 };
  if (i % 2) y += Math.max(h, H[BOARDS[i - 1][0]] ?? 1600) + 420;
});
notes.calm = { x: 0, y: boards['Calm-phone.dc.html'].y - 240, text: 'Calm flow, in cobalt and coral', kind: 'title1', maxW: 2160 };
const cf = new URL('canvas.json', out), at = existsSync(cf) ? JSON.parse(readFileSync(cf)).createdOnFiles.at : new Date().toISOString().slice(0, 19) + 'Z';
writeFileSync(cf, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at }, title: 'MetaBread main screen', launch: { view: 'canvas' }, pages: [], boards, order: [...BOARDS, ...CALM].map(b => b[0] + '.dc.html'), notes, designSystems: [] }, null, 1));
