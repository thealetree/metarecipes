// Shared tokens, sample data and drawing helpers for the mockups.
export const T = {
  a: { font: 'Schibsted Grotesk', ink: '#1d2326', soft: '#5a6468', line: '#dfe3e4', set: '#d93a22', setInk: '#fff', moved: '#9fd6f5', idle: '#f1e4cd', birch: '#ecdcc0',
       work: '#f7cf4d', rise: '#9ad4b0', cook: '#f59a4c', cool: '#d5dbde' },
  b: { font: 'Hanken Grotesk', ink: '#17302a', soft: '#53665f', line: '#dbe3df', set: '#0f5b4a', setInk: '#fff', moved: '#ffc23d', idle: '#ffffff', birch: '#e9d7b6',
       work: '#f6aebd', rise: '#a5d3ee', cook: '#f2805f', cool: '#d6dddb' },
  c: { font: 'Familjen Grotesk', ink: '#141a3a', soft: '#555b78', line: '#dcdfea', set: '#1f3fd1', setInk: '#fff', moved: '#ff8b78', idle: '#eef0f7', birch: '#eedfc4',
       work: '#ffd84d', rise: '#93dfc4', cook: '#ffa647', cool: '#d8dbe6', bg: '#ffffff', link: '#1f3fd1', wait: '99', barInk: '#141a3a', dot: '#f2604a' },
  night: { font: 'Familjen Grotesk', ink: '#eef0fb', soft: '#aab1d2', line: '#2d3459', set: '#4562f5', setInk: '#fff', moved: '#ff8b78', idle: '#252c52', birch: '#eedfc4',
       work: '#ffd84d', rise: '#93dfc4', cook: '#ffa647', cool: '#d8dbe6', bg: '#11152c', link: '#a3b4ff', wait: 'bf', barInk: '#141a3a', dot: '#ff8b78' },
};

export const TRAITS = [['Airiness', 66, 47, 'set'], ['Stretchiness', 62, 50, 'moved'], ['Crispness', 50, 53, 'moved'], ['Tanginess', 23, 23, ''], ['Richness', 49, 49, ''], ['Earthiness', 25, 28, 'moved']];
export const ING = [['flour', 'Bread flour', '341 g', '330'], ['spelt', 'Spelt', '38 g', '58'], ['water', 'Water', '318 g', '305'], ['starter', 'Starter', '81 g'], ['oil', 'Olive oil', '60 g'], ['salt', 'Salt', '9 g'], ['yeast', 'Yeast', '0.9 g']];
export const OFF = [['milk', 'Milk'], ['egg', 'Eggs'], ['butter', 'Butter'], ['sugar', 'Sugar'], ['herb', 'Herbs']];
export const HOW = [['Fold', '3 times'], ['Bake', '425°F'], ['Hot stone', '3 min']];
export const STEPS = [
  ['Mix', '10 min', 10, 'work', 'Stir <b>81 g</b> starter and <b>0.9 g</b> yeast into <b>318 g</b> lukewarm water. Add <b>341 g</b> bread flour, <b>38 g</b> spelt, <b>9 g</b> salt and <b>13 g</b> olive oil.'],
  ['Rise and fold', '2 to 2½ h', 130, 'rise', 'Cover. Stretch and fold <b>3 times</b> in the first hour, then leave it until puffy.'],
  ['Rise in the dish', '1¼ to 1½ h', 85, 'rise', 'Oil the dish with <b>32 g</b> olive oil and tip in the dough. It’s ready when it jiggles. Heat the oven and stone to <b>425°F</b> for the last 45 min.'],
  ['Bake', '28 to 36 min', 32, 'cook', 'Dimple, then top with <b>15 g</b> olive oil and <b>1 tsp</b> flaky salt. Bake on the rack above the stone until deep gold, <b>200 to 205°F</b> inside.'],
  ['Crisp', '3 min', 3, 'work', 'Take the bread out of the dish. Slide the bread alone onto the hot stone.'],
  ['Cool', '15 min', 15, 'cool', 'Leave it on a wire rack so the bottom stays crisp.'],
];

export const css = o => Object.entries(o).map(([k, v]) => `${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}: ${typeof v === 'number' && !/^(flex|opacity|lineHeight|fontWeight|zIndex)$/.test(k) ? v + 'px' : v}`).join('; ');
export const el = (tag, st, kids = '', attr = '') => `<${tag}${attr ? ' ' + attr : ''} style="${css(st)}">${[].concat(kids).join('\n')}</${tag}>`;
export const div = (st, kids, attr) => el('div', st, kids, attr);
export const n1 = x => +x.toFixed(1);

/* ---------- dial: flat disc, one notch, small tick where it started ---------- */
export function dial(t, [name, v, was, st], size, { ring = false, num = 28 } = {}) {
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
export const knob = (t, d, size, o = {}) => el('button', { border: 0, background: 'none', padding: 0, font: 'inherit', color: t.ink, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }, [
  dial(t, d, size, o), el('span', { fontSize: o.label ?? 15, fontWeight: 600, lineHeight: 1.2 }, d[0]),
  el('span', { fontSize: 14, lineHeight: 1.3, color: t.soft, minHeight: 18 }, d[3] ? `was ${d[2]}` : '')], `aria-label="${d[0]}, ${d[1]} of 100"`);

/* ---------- the food: one abstract slab ---------- */
export function slab(t, w, h, { n = 6, air = .66, herbs = true, crust = '#d98a35', base = '#a9581f', crumb = '#fbe6b6', hole = '#f0c983', oil = '#f7cf4d', count = 46, sprigs = 9 } = {}) {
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
export const pic = (vw, vh, inner, st = {}) => `<svg viewBox="0 0 ${vw} ${vh}" role="img" aria-label="Focaccia cut through: tall, open crumb with a golden crust" style="${css({ display: 'block', width: '100%', height: 'auto', ...st })}">${inner}</svg>`;

/* ---------- ingredient shapes, standing on y=80 ---------- */
export const SH = {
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
export const shape = (t, id, h, on = true) => `<svg viewBox="0 0 60 82" height="${h}" width="${n1(h * 60 / 82)}" aria-hidden="true" style="display: block; flex: none"${on ? '' : ` stroke="${t.soft}" stroke-width="1.800000" stroke-linejoin="round"`}>${SH[id](on ? x => x : () => 'none').join('').replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1')}</svg>`;

/* ---------- shared parts ---------- */
export const btn = (t, label, st = {}) => el('button', { font: 'inherit', fontSize: 16, fontWeight: 600, color: t.ink, background: 'none', border: 0, minHeight: 44, padding: '0 10px', cursor: 'pointer', whiteSpace: 'nowrap', ...st }, label);
export const top = (t, pad) => div({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `10px ${pad}px` }, [
  el('span', { fontSize: 20, fontWeight: 700 }, 'MetaBread'), div({ display: 'flex', marginRight: -10 }, [btn(t, 'Find'), btn(t, 'Pantry'), btn(t, 'Saved')])]);
export const key = t => div({ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', fontSize: 15, alignItems: 'center' }, [['You turned', t.set], ['Moved with it', t.moved]].map(([l, c]) => el('span', { display: 'inline-flex', alignItems: 'center', gap: 7 }, [el('span', { width: 14, height: 14, borderRadius: 7, background: c }), l])));
export const undo = (t, st) => div({ display: 'flex', gap: 8, flexWrap: 'wrap', ...st }, ['Undo', 'Surprise me', 'More knobs'].map(l => btn(t, l, { border: `2px solid ${t.ink}`, borderRadius: 22, padding: '0 16px' })));
export const h2 = (t, s, size = 26, st = {}) => el('h2', { margin: 0, fontSize: size, lineHeight: 1.1, fontWeight: 700, ...st }, s);
export const tot = STEPS.reduce((a, s) => a + Math.sqrt(s[2]), 0);
export const pale = c => c + '80';
export const bar = (t, h = 44) => div({ display: 'flex', gap: 3 }, STEPS.map((s, i) => div({ flex: `${n1(Math.sqrt(s[2]) / tot * 100)} 1 0`, minWidth: 20, height: h, background: ['work'].includes(s[3]) ? t[s[3]] : pale(t[s[3]]), borderTop: `5px solid ${t[s[3]]}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700 }, String(i + 1))), 'role="img" aria-label="Timeline: mix 10 min, rise 2 h 10 min, rise in the dish 1 h 25 min, bake 32 min, crisp 3 min, cool 15 min"');
export const when = (t, big = 26) => div({ display: 'flex', flexDirection: 'column', gap: 2 }, [
  el('span', { fontSize: big, fontWeight: 700, lineHeight: 1.15 }, 'Start 1:25 PM, eat 6:00 PM'), el('span', { fontSize: 16, color: t.soft }, '4 h 35 min, about 25 min hands-on')]);
export const steps = (t, gap = 20) => el('ol', { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap }, STEPS.map((s, i) => el('li', { display: 'grid', gridTemplateColumns: '36px minmax(0, 1fr)', gap: 14 }, [
  el('span', { width: 36, height: 36, background: t[s[3]], display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }, String(i + 1)),
  div({}, [div({ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', paddingTop: 5 }, [el('h3', { margin: 0, fontSize: 18, fontWeight: 700 }, s[0]), el('span', { fontSize: 16, whiteSpace: 'nowrap' }, s[1])]), el('p', { margin: '4px 0 0', fontSize: 16, lineHeight: 1.5 }, s[4].replace(/(\d) (g|tsp|times)</g, '$1&nbsp;$2<'))])])));
export const amt = (t, [, , now, was], size) => el('span', { display: 'inline-flex', alignItems: 'baseline', gap: 8, whiteSpace: 'nowrap' }, [was ? el('span', { fontSize: 15, color: t.soft }, `${was} →`) : '', el('span', { fontSize: size, fontWeight: 700, padding: '1px 7px', marginRight: -7, background: was ? t.moved : 'none' }, now)]);
export const rows = (t, { size = 22, icons = 34 } = {}) => el('ul', { listStyle: 'none', margin: 0, padding: 0 }, ING.map(g => el('li', { display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, borderTop: `1px solid ${t.line}` }, [icons ? shape(t, g[0], icons) : '', el('span', { flex: '1 1 0', fontSize: 17, fontWeight: 500 }, g[1]), amt(t, g, size)])));
export const how = t => el('ul', { listStyle: 'none', margin: 0, padding: 0 }, HOW.map(g => el('li', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, borderTop: `1px solid ${t.line}`, fontSize: 17 }, [el('span', { fontWeight: 500 }, g[0]), el('span', { fontWeight: 700 }, g[1])])));
export const add = (t, l = 'Add an ingredient or technique') => btn(t, `+ ${l}`, { border: `2px solid ${t.ink}`, borderRadius: 22, padding: '0 16px', alignSelf: 'flex-start' });
export const sure = t => el('a', { color: t.ink, fontSize: 16, fontWeight: 600, minHeight: 44, display: 'inline-flex', alignItems: 'center' }, 'How sure is this?', 'href="#sure"');
export const grid = (cols, gap, kids, st = {}) => div({ display: 'grid', gridTemplateColumns: cols, gap, ...st }, kids);
export const eq = n => `repeat(${n}, minmax(0, 1fr))`;
export const col = (gap, kids, st = {}) => div({ display: 'flex', flexDirection: 'column', gap, ...st }, kids);
export const why = 'Airier: more water, less spelt.';

