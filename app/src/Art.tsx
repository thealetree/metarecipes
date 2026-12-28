import { createMemo, For, Match, Show, Switch } from 'solid-js';
import type { State } from '../../packages/engine/src/index.ts';
import { glide } from './motion.ts';

const W = 620, H = 210, FLOOR = 204;
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i]! - x) * t)).join(' ')})`;
const PALE = [252, 226, 170], GOLD = [240, 162, 58], DEEP = [150, 78, 30];
const crust = (b: number) => (b < 60 ? mix(PALE, GOLD, b / 60) : mix(GOLD, DEEP, (b - 60) / 40));
const under = (b: number) => mix([222, 170, 104], [112, 50, 16], b / 100);
/* Bubbles have fixed places. Only their size changes, growing from nothing, so none ever pops in. */
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const HOLES: { x: number; y: number; size: number; from: number }[] = [];
for (let i = 0; i < 4000 && HOLES.length < 34; i++) {
  const h = { x: rnd(), y: rnd(), size: HOLES.length < 7 ? .75 + rnd() * .5 : .25 + rnd() * .35, from: 0 };
  if (HOLES.every(o => Math.hypot((o.x - h.x) * 4.2, o.y - h.y) > (o.size + h.size) * .23)) { h.from = HOLES.length < 7 ? 26 + HOLES.length * 5 : (HOLES.length % 9) * 7; HOLES.push(h); }
}

/** One drawing for every food. Everything inside a shape changes smoothly; changing shape cross-fades. */
export function Art(p: { state: State; feel: Record<string, number>; label: string }) {
  const g = (k: string) => glide(() => p.feel[k]!, 14);
  const air = g('airiness'), thick = g('thickness'), brown = g('browning'), flaky = g('flakiness'), rich = g('richness'), earthy = g('earthiness');
  const has = (id: string) => p.state.on[`bread:${id}`] === true;
  const c = createMemo(() => crust(brown())), u = createMemo(() => under(brown()));
  const crumb = createMemo(() => mix(mix([255, 238, 200], [255, 226, 150], rich() / 100).match(/\d+/g)!.map(Number), [205, 160, 110], Math.min(1, earthy() / 110)));
  const Holes = (q: { x: number; y: number; w: number; h: number }) => <For each={HOLES}>{o => {
    const r = () => Math.max(0, Math.min(1, (air() - o.from) / 45)) * o.size * q.h * .15 * (.6 + air() / 110);
    return <ellipse class="hole" cx={q.x + q.w * (.05 + o.x * .9)} cy={q.y + q.h * (.16 + o.y * .7)} rx={r() * 1.2} ry={r()} />;
  }}</For>;
  const Sprig = (q: { x: number; y: number }) => <path transform={`translate(${q.x} ${q.y}) rotate(58)`} class="sprig" d="M0 0V-30M0-9q7-11 16-9q-4 11-16 9M0-16q-7-11-16-9q4 11 16 9M0-24q7-11 16-9q-4 11-16 9" />;
  const Dots = (q: { at: [number, number][] }) => <For each={q.at}>{([x, y]) => <ellipse class="seed" cx={x} cy={y} rx="5" ry="3" />}</For>;

  const slab = () => { const h = () => 30 + thick() * 1.45, top = () => FLOOR - h(), n = 4, sp = W / n, dr = 21;
    const line = (i: number, d: number, b: number) => { const t = top() + d, r = 20 - i * .4; let s = `M${i} ${b}V${t + r}Q${i} ${t} ${i + r} ${t}`; for (let q = 0; q < n; q++) s += has('topOil') ? `H${sp * (q + .5) - dr}a${dr} ${dr * Math.min(1, h() / 90)} 0 0 0 ${2 * dr} 0` : ''; return `${s}H${W - i - r}Q${W - i} ${t} ${W - i} ${t + r}V${b}Z`; };
    return <><path d={line(0, 0, FLOOR)} fill={c()} /><path d={`M0 ${FLOOR - 11}H${W}V${FLOOR}H0Z`} fill={u()} /><path d={line(12, 12, FLOOR - 11)} fill={crumb()} />
      <Holes x={12} y={top() + 30} w={W - 24} h={Math.max(0, h() - 44)} />
      <Show when={has('topOil')}><For each={[0, 1, 2, 3]}>{q => <path class="oil" d={`M${sp * (q + .5) - dr} ${top()}a${dr} ${dr * Math.min(1, h() / 90)} 0 0 0 ${2 * dr} 0Z`} />}</For></Show>
      <Show when={has('herbs')}><Sprig x={sp} y={top() + 2} /><Sprig x={sp * 3} y={top() + 2} /></Show><Show when={has('seeds')}><Dots at={[.08, .22, .29, .46, .54, .72, .79, .93].map(x => [x * W, top() + 5])} /></Show></>; };
  const strands = () => { const s = () => 6 + thick() * .42; return <For each={[0, 1, 2, 3, 4, 5, 6]}>{i => { const y = 38 + i * 23, off = i % 2 ? 31 : 0; let d = `M${20 + off} ${y}`; for (let q = 0; q < 7; q++) d += `q39 ${q % 2 ? 21 : -21} 78 0`;
    return <path d={d} fill="none" stroke={[mix([255, 233, 150], [255, 205, 50], rich() / 100), mix([240, 162, 58], [190, 120, 60], earthy() / 100), mix([255, 236, 180], [255, 218, 110], rich() / 100)][i % 3]} stroke-width={s()} stroke-linecap="round" />; }}</For>; };
  const discs = () => { const h = () => 14 + thick() * .5, n = 4, b = () => FLOOR - n * (h() + 3); return <><For each={[0, 1, 2, 3]}>{i => { const x = 118 + [0, 15, -12, 6][i]!, y = () => FLOOR - (i + 1) * (h() + 3) + 3; return <><rect x={x} y={y()} width="384" height={h()} rx={h() / 2} fill={c()} /><rect x={x + h() * .12} y={y() + h() * .3} width={384 - h() * .24} height={h() * .4} rx={h() * .12} fill={crumb()} /></>; }}</For>
    <Show when={has('butter')}><rect class="oil" x="282" y={b() - 17} width="62" height="20" rx="2" /></Show></>; };
  const ring = () => { const ry = () => 34 + thick() * .5, cy = () => FLOOR - ry() - 8; return <><ellipse cx="310" cy={cy() + 10} rx="190" ry={ry()} fill={u()} /><ellipse cx="310" cy={cy()} rx="190" ry={ry()} fill={c()} /><ellipse class="page" cx="310" cy={cy() - 4} rx={58 - air() * .22} ry={ry() * (.31 - air() * .0012)} /><path d={`M${310 - 138} ${cy() - ry() * .28}A150 ${ry() * .72} 0 0 1 ${310 - 30} ${cy() - ry() * .7}`} class="shine" />
    <Show when={has('seeds')}><Dots at={[[-150, .05], [-118, .35], [-70, .62], [-12, .72], [52, .68], [112, .45], [150, .1], [-100, -.5], [70, -.66], [128, -.35]].map(([x, y]) => [310 + x!, cy() + y! * ry()])} /></Show></>; };
  const round = () => { const h = () => 46 + thick() * 1.35, top = () => FLOOR - h(); const dome = (i: number, b: number) => `M${100 + i} ${b}V${top() + h() * .66}C${100 + i} ${top() + i * .9 - 4} ${520 - i} ${top() + i * .9 - 4} ${520 - i} ${top() + h() * .66}V${b}Z`;
    return <><path d={dome(0, FLOOR)} fill={c()} /><path d={`M100 ${FLOOR - 11}H520V${FLOOR}H100Z`} fill={u()} /><path d={dome(12, FLOOR - 11)} fill={crumb()} /><Holes x={150} y={top() + h() * .3} w={320} h={h() * .6} /></>; };
  const tart = () => { const t = () => 13 + thick() * .32, h = 92; return <><path d={`M96 ${FLOOR - h}L128 ${FLOOR}H492L524 ${FLOOR - h}H${524 - t() * 1.6}L${492 - t()} ${FLOOR - t()}H${128 + t()}L${96 + t() * 1.6} ${FLOOR - h}Z`} fill={c()} stroke={c()} stroke-width="8" stroke-linejoin="round" />
    <For each={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]}>{i => <circle cx={112 + i * 36} cy={FLOOR - h - 2} r={16 + thick() * .08} fill={i % 2 ? c() : u()} />}</For><For each={[0, 1, 2]}>{i => <path d={`M${134 + t()} ${FLOOR - t() * (.25 + i * .25)}H${486 - t()}`} class="layer" stroke-width={flaky() * .035} />}</For></>; };
  const sheets = () => { const t = () => 6 + thick() * .35; return <For each={[0, 1, 2, 3, 4]}>{i => <path d={`M${130 + (i % 2) * 14} ${FLOOR - i * (t() + 13)}l70 -34H${500 + (i % 2) * 14}l-70 34Z`} fill={i % 2 ? crumb() : c()} stroke={u()} stroke-width={t() * .55} stroke-linejoin="round" />}</For>; };
  return <svg class="art" viewBox={`-6 -6 ${W + 12} ${H + 10}`} role="img" aria-label={p.label}><Switch>
    <Match when={p.state.pick['form'] === 'slab'}><g>{slab()}</g></Match><Match when={p.state.pick['form'] === 'strands'}><g>{strands()}</g></Match><Match when={p.state.pick['form'] === 'disc'}><g>{discs()}</g></Match>
    <Match when={p.state.pick['form'] === 'ring'}><g>{ring()}</g></Match><Match when={p.state.pick['form'] === 'case'}><g>{tart()}</g></Match><Match when={p.state.pick['form'] === 'sheet'}><g>{sheets()}</g></Match><Match when={true}><g>{round()}</g></Match>
  </Switch></svg>;
}
