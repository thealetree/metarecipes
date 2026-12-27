// Writes the main-screen mockups (A, B, C and the calm flow) into design/project/.
// Numbers come from the focaccia prototype's model: airiness turned from 47 to 66.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { T, TRAITS, ING, OFF, HOW, STEPS, css, el, div, n1, dial, knob, slab, pic, SH, shape, btn, top, key, undo, h2, tot, pale, bar, when, steps, amt, rows, how, add, sure, grid, eq, col, why } from './lib.mjs';
import { FLOW, ROWS } from './flow.mjs';
const out = new URL('./project/', import.meta.url);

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

const BOARDS = [
  ['Main', 'A. Worktop, phone', 'a', aPhone, 360], ['A-desktop', 'A. Worktop, desktop', 'a', aDesk, 1280],
  ['B-phone', 'B. Shelf, phone', 'b', bPhone, 360], ['B-desktop', 'B. Shelf, desktop', 'b', bDesk, 1280],
  ['C-phone', 'C. Cut paper, phone', 'c', cPhone, 360], ['C-desktop', 'C. Cut paper, desktop', 'c', cDesk, 1280]];
const hFile = new URL('./heights.json', import.meta.url), H = existsSync(hFile) ? JSON.parse(readFileSync(hFile)) : {};
const boards = {}, notes = {}; let y = 0;
[...BOARDS, ...FLOW].forEach(([f, title, k, fn, w, pos], i) => {
  const t = T[k], h = H[f] ?? pos?.h ?? 1600;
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
a{color:${t.ink}}a:hover{color:${t.link ?? t.set}}
</style>
</helmet>
${div({ width: w, minHeight: h, boxSizing: 'border-box', background: t.bg ?? '#ffffff', color: t.ink, fontFamily: `'${t.font}', system-ui, sans-serif` }, fn(t), 'data-root="1"')}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`);
  if (pos) { boards[f + '.dc.html'] = { x: pos.x, y: 0, w, h, title, page: 'now' }; return; }
  boards[f + '.dc.html'] = { x: i % 2 ? 440 : 0, y, w, h, title, page: 'round1' };
  if (i % 2 === 0) notes['t' + k] = { x: 0, y: y - 240, text: title.split(',')[0], kind: 'title1', maxW: 1720, page: 'round1' };
  if (i % 2) y += Math.max(h, H[BOARDS[i - 1][0]] ?? 1600) + 420;
});
let ry = 0;
for (const [id, text] of ROWS) {
  const fs = FLOW.filter(f => f[5].row === id).map(f => boards[f[0] + '.dc.html']);
  fs.forEach(b => { b.y = ry; });
  notes['row-' + id] = { x: 0, y: ry - 240, text, kind: 'title1', maxW: Math.max(...fs.map(b => b.x + b.w)), page: 'now' };
  ry += Math.max(...fs.map(b => b.h)) + 420;
}
const cf = new URL('canvas.json', out), at = existsSync(cf) ? JSON.parse(readFileSync(cf)).createdOnFiles.at : new Date().toISOString().slice(0, 19) + 'Z';
writeFileSync(cf, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at }, title: 'MetaBread main screen', launch: { view: 'canvas', page: 'now' }, pages: [{ id: 'now', name: 'Approved layout' }, { id: 'round1', name: 'Round 1' }], boards, order: [...BOARDS, ...FLOW].map(b => b[0] + '.dc.html'), notes, designSystems: [] }, null, 1));
