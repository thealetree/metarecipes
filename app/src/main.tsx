import '@fontsource-variable/familjen-grotesk';
import './style.css';
import { createEffect, createMemo, createSignal, For, Index, Show, type JSX } from 'solid-js';
import { render } from 'solid-js/web';
import type { Id } from '../../packages/engine/src/index.ts';
import { allergens, lidded, bread, LANDMARKS, typical, write, room } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import { Beyond } from './Beyond.tsx';
import { Tip } from './Tip.tsx';
import { Fit } from './Fit.tsx';
import { clock, Eat, planned, Size } from './Size.tsx';
import { Cook } from './Cook.tsx';
import { absent, FOOD, Row, setOpenRow, Ghost } from './Row.tsx';
import { Guide, setGuiding } from './Guide.tsx';
import { Pantry, setStocking, Short } from './Pantry.tsx';
import { strict } from './pantry.ts';
import { Learned } from './Log.tsx';
import { Knob } from './Knob.tsx';
import { Picker, setPicking } from './Picker.tsx';
import { Vibe } from './Vibe.tsx';
import { Saved, setShowing } from './Saved.tsx';
import { Timers } from './Timers.tsx';
import { Tools } from './Tools.tsx';
import { Welcome } from './Welcome.tsx';
import { settled } from './motion.ts';
import { arrive, share, shared } from './share.ts';
import * as T from './taste.ts';
import * as S from './store.ts';
import { Timeline } from './Timeline.tsx';
import { amount, brief, cap, list, minutesFrom, nameOf, say, lasts } from './words.ts';

const COOKING = ['boil', 'steam', 'bake', 'griddle', 'fry'].map(x => `bread:${x}`);
const HOW = bread.controls.filter(c => c.toggle && c.id !== 'bread:mixer' && !FOOD.includes(c.id)).map(c => c.id);
const [more, setMore] = createSignal(false), [adding, setAdding] = createSignal(false);

function Knobs() {
  // A pinned knob keeps showing its goal while the recipe falls short of it.
  const goal = (k: Id) => { if (S.turned() === k && S.asked() !== null) return S.asked(); const p = S.pin(); return p?.trait === k && !S.dragging() && Math.abs(p.value - S.feel()[k]!) > 1.5 ? p.value : null; };
  const one = (k: Id) => <Knob name={nameOf(k)} tip={k} value={T.felt(k, S.feel()[k]!)} was={T.felt(k, S.felt()[k]!)} on={S.turned() === k} asked={(g => (g === null ? null : T.felt(k, g)))(goal(k))} grab={() => S.grab(k)} pull={v => S.pull(T.asked(k, v))} release={() => S.release()} pinned={S.pin()?.trait === k} pin={() => S.pinTo(k)}><Show when={S.edge()?.trait === k && S.edge()}>{e => <Beyond edge={e()} />}</Show><Show when={S.arrived()?.trait === k && S.arrived()}>{a => <em class="now" aria-hidden="true">{a().name}</em>}</Show></Knob>;
  const rest = () => bread.traits.map(t => t.id).filter(k => !S.knobs().includes(k));
  return <section aria-label="How it feels" onMouseDown={e => { if (!(e.target as Element).closest('button, input')) e.preventDefault(); }}>
    <div class="knobs"><For each={S.knobs()}>{one}</For></div>
    <Show when={more()}><div class="knobs extra"><For each={rest()}>{one}</For>
      <Knob name="Time available" tip="time" value={S.toTime(S.state().timeCeiling)} was={S.toTime(S.before().timeCeiling)} on={S.turned() === 'time'} asked={S.turned() === 'time' ? S.asked() : null} show={v => brief(S.fromTime(v))} read={s => S.toTime(minutesFrom(s))} grab={S.grabTime} pull={S.pullTime} release={S.releaseTime} />
    </div></Show>
    <Status /><Fit />
    <div class="links"><button class="link" data-tip="undo" disabled={!S.canUndo()} onClick={S.undo}>Undo</button><Show when={S.canRedo()}><button class="link" data-tip="redo" onClick={S.redo}>Redo</button></Show><Show when={S.canUndo()}><button class="link" data-tip="reset" onClick={S.reset}>Reset</button></Show>
      <button class="link" data-tip="more" aria-expanded={more()} onClick={() => setMore(!more())}>{more() ? 'Fewer knobs' : 'More knobs'}</button><button class="link" data-tip="surprise" onClick={S.surprise}>Surprise me</button></div>
  </section>;
}

/** One line under the knobs that always has something to say, so nothing below it jumps mid-drag. */
function Status() {
  const changed = createMemo(() => { const a = S.weighed(), b = S.weights(); return Object.keys(b).filter(k => a[k] !== undefined && b[k]! > .3).map(k => ({ k, r: Math.log(b[k]! / a[k]!) })).filter(x => Math.abs(x.r) > .04).sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, 2); });
  const line = () => { const p = S.problem(); if (p) return p.text; const n = S.notes()[0]; if (n) return `${nameOf(n.id)} is now ${amount(n.id, n.to)}. ${n.why}`;
    if (S.crossed()) return S.crossed()!;
    const c = changed(); if (S.turned() && c.length) return `${list(c.map(x => `${x.r > 0 ? 'more' : 'less'} ${nameOf(x.k).toLowerCase()}`)).replace(/^./, x => x.toUpperCase())}`; const g = S.pin(); if (g && !S.turned()) { const at = T.felt(g.trait, S.feel()[g.trait]!), to = T.felt(g.trait, g.value), name = nameOf(g.trait); return Math.abs(at - to) > 1.5 ? `${name} is pinned at ${Math.round(to)}. ${Math.round(at)} is as near as this recipe gets.` : `${name} is pinned at ${Math.round(to)}. Everything else works around it.`; }
    return S.turned() ? ' ' : matchMedia('(pointer: coarse)').matches ? 'Drag a knob sideways' : 'Drag a knob up or right for more'; };
  const calm = settled(line, 90);
  return <div class="status">
    <p classList={{ soft: !S.problem() && !S.turned() && !S.notes().length }} role="status">{calm()}</p>
    <Show when={S.problem()}>{p => <button class="outline" onClick={() => S.fix(p().fix)}>{p().fixText}</button>}</Show>
  </div>;
}

function InIt() {
  const on = (ids: Id[]) => createMemo(() => ids.filter(id => S.state().on[id] && (id !== 'bread:lid' || lidded(S.state()))), [], { equals: (a, b) => a.join() === b.join() });
  const food = on(FOOD), how = on(HOW);
  // Everyone knows bread has wheat in it, so only the rest is worth a line.
  const others = createMemo(() => allergens(S.state()).filter(x => x !== 'wheat' && x !== 'rye'));
  // The list stays open, since people often add more than one thing.
  const add = (id: Id) => S.flip(id, true);
  // Yeast and sourdough starter work alone or together, so where one is, the other is on offer.
  const LIFT = ['bread:yeast', 'bread:starter'], spare = createMemo(() => (LIFT.some(id => S.state().on[id]) ? LIFT.filter(id => !S.state().on[id] && !absent(id)) : []), [], { equals: (a, b) => a.join() === b.join() });
  return <section aria-label="What’s in it"><div class="head"><h2>What’s in it</h2><button class="outline" data-tip="add" aria-expanded={adding()} onClick={() => setAdding(!adding())}>{adding() ? 'Done' : '+ Add'}</button></div>
    <Show when={adding()}><div class="add"><h3>Ingredients</h3><div class="chips"><For each={FOOD.filter(id => !S.state().on[id] && !absent(id))}>{id => <button class="outline" data-tip={id} onClick={() => add(id)}>{nameOf(id)}</button>}</For></div>
      <Show when={FOOD.some(id => !S.state().on[id] && absent(id))}><h3>Not in your pantry</h3><div class="chips lacking"><For each={FOOD.filter(id => !S.state().on[id] && absent(id))}>{id => <button class="outline" data-tip={id} onClick={() => add(id)}>{nameOf(id)}</button>}</For></div></Show>
      <button class="link" data-tip="pantry" onClick={() => setStocking(true)}>{strict() ? 'Change your pantry' : 'Set up your pantry'}</button><h3>Techniques</h3><div class="chips"><For each={HOW.filter(id => !S.state().on[id] && !COOKING.includes(id) && (id !== 'bread:lid' || lidded(S.state())))}>{id => <button class="outline" data-tip={id} onClick={() => add(id)}>{nameOf(id)}</button>}</For></div></div></Show>
    <Short /><Size />
    <ul class="rows two"><For each={food()}>{id => <Row id={id} />}</For><For each={spare()}>{id => <Ghost id={id} />}</For></ul>
    <Show when={others().length}><p class="soft hint">Besides flour, it contains {list(others())}.</p></Show>
    <h3 class="sub">How it’s made</h3>
    <ul class="rows two"><For each={how()}>{id => <Row id={id} />}</For><Row id="bread:thick" /><Show when={['bake', 'griddle', 'fry'].some(x => S.state().on[`bread:${x}`])}><Row id="bread:dark" /></Show></ul>
  </section>;
}

function Recipe() {
  const [openSteps, setOpenSteps] = createSignal<ReadonlySet<number>>(new Set([0]));
  // Words wait for a pause in the drag; weights and times above keep moving.
  const calm = settled(S.state, 160), steps = createMemo(() => (bread.problem(calm()) ? [] : write(calm(), say())), [], { equals: false });
  const live = createMemo(() => (S.problem() ? [] : write(S.state(), say()))), all = () => openSteps().size >= steps().length;
  const bold = (s: string): JSX.Element => s.split(/((?:\d[\d,.]*[⅛¼⅜½⅝¾⅞]?|[⅛¼⅜½⅝¾⅞])(?: to \d+)? ?(?:g|oz|mm|cm|cups?|tbsp|tsp|eggs?|minutes?|hours?|seconds)\b|\d+°[FC])/).map((x, i) => (i % 2 ? <b>{x.replaceAll(' ', '\u00a0')}</b> : x));
  // The time above is for one go, so say what batches would add while that is still undecided.
  const extra = createMemo(() => { const r = S.problem() ? null : room(calm()), b = r?.kind === 'over' ? r.offers.find(o => o.id === 'batches') : null; return b ? Math.max(0, bread.minutes(b.state) - bread.minutes(calm())) : 0; });
  const flip = (i: number) => { const n = new Set(openSteps()); n.has(i) ? n.delete(i) : n.add(i); setOpenSteps(n); };
  return <section class="recipe" aria-label="Recipe"><div class="head"><h2>Recipe</h2><Show when={!S.problem()}><button class="link" onClick={() => setOpenSteps(all() ? new Set([0]) : new Set(steps().map((_, i) => i)))}>{all() ? 'Close steps' : 'Open all steps'}</button></Show></div>
    <Show when={!S.problem()} fallback={<p class="soft">There’s no recipe until that’s fixed: {S.problem()!.text}</p>}>
      <Eat extra={extra()} />
      <Timeline steps={live()} edit />
      <ol class="rows steps"><Index each={steps()}>{(s, i) => <li><button class="row" aria-expanded={openSteps().has(i)} onClick={() => flip(i)}><span class="n">{i + 1}</span><span classList={{ strong: openSteps().has(i) }}>{s().title}<Show when={planned()}>{t => <span class="at">{clock(t() + 6e4 * steps().slice(0, i).reduce((n, x) => n + x.minutes, -(s().ahead ?? 0)))}</span>}</Show></span><span class="soft">{lasts(s())}</span></button>
        <Show when={openSteps().has(i)}><div class="say"><p>{bold(s().text)}</p><p class="soft">{s().cue}</p><For each={s().safety}>{x => <p class="care">{x}</p>}</For></div></Show></li>}</Index></ol>
      <button class="solid" data-tip="cook" onClick={() => { S.startCooking(); scrollTo(0, 0); }}>Start cooking</button>
    </Show></section>;
}

/** Slide between this food and another. Everything in between is a real recipe. */
function Blend() {
  return <Show when={S.mix()} fallback={<button class="link" data-tip="blend" onClick={() => setPicking('blend')}>Blend with another food</button>}>{m => <div class="blend">
    <button class="end" onClick={() => { S.slideTo(0); S.slid(); }}>{cap(m().name.name)}</button>
    <input type="range" min="0" max="100" step="1" aria-label={`Blend from ${m().name.name} to ${m().to.name}`} aria-valuetext={`${Math.round(m().t * 100)}% ${m().to.name}`} value={m().t * 100} onInput={e => S.slideTo(+e.currentTarget.value / 100)} onChange={S.slid} />
    <button class="end" onClick={() => { S.slideTo(1); S.slid(); }}>{cap(m().to.name)}</button>
    <button class="link" onClick={S.stopBlend}>Keep this mix</button></div>}</Show>;
}

function Sure() {
  const t = () => typical(S.name().l), read = LANDMARKS.reduce((n, l) => n + typical(l).recipes, 0);
  return <details class="sure"><summary>How sure is this?</summary><p>{cap(S.name().l.name)} starts from the middle of {t().recipes} {t().recipes === 1 ? 'recipe' : 'recipes'} from {t().sites} {t().sites === 1 ? 'source' : 'sources'}{t().recipes < 6 ? ', which is few, so treat it as a first guess' : ''}. All {LANDMARKS.length} foods together draw on {read}. The knob scores are estimates: they follow what’s known about flour, but no one has baked every mix. Trust your eyes over the clock.</p><Learned /></details>;
}

/** On the welcome page the guide is already there, further down. Everywhere else it opens over the page. */
const guide = () => { const how = document.getElementById('how'); how ? how.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) : setGuiding(true); };
const Nav = () => <nav><button class="link" data-tip="saved" aria-haspopup="dialog" onClick={() => setShowing(true)}>Saved</button><button class="link" data-tip="pantry" aria-haspopup="dialog" onClick={() => setStocking(true)}>Pantry</button><button class="link" data-tip="guide" onClick={guide}>Guide</button></nav>;

const here = () => /^#bread(\/|$)/.test(location.hash);
arrive();
const [inside, setInside] = createSignal(here());
addEventListener('hashchange', () => { arrive(); setInside(here()); scrollTo(0, 0); });
export const enter = () => { if (!here()) location.hash = 'bread'; };
function App() {
  const label = createMemo(() => S.name()), about = settled(() => label().about, 120), look = createMemo(() => (S.state().pick['form'] === label().l.pick['form'] ? label().l.look : undefined));
  createEffect(() => { document.title = inside() ? `${cap(label().l.name)} · MetaBread` : 'MetaBread'; });
  // A long name gets smaller letters, so it always fits on one line and nothing below it moves.
  const size = () => label().l.name.length + 1.6;
  return <><Show when={!S.cook()} fallback={<Cook />}><Show when={inside()} fallback={<Welcome enter={enter} nav={<Nav />} />}><header><a class="brand" href="#">MetaBread</a><Nav /></header>
    <main>
      <div class="hero"><h1 style={{ '--n': size() }}><button class="name" data-tip="name" aria-haspopup="dialog" onClick={() => setPicking('open')}>{cap(label().l.name)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></button></h1><p class="soft">{about()}</p><Art state={S.state()} feel={S.feel()} look={look()} label={`${label().l.name}, ${about()}`} /><div class="links"><Blend /><Show when={!S.mix()}><button class="link" data-tip="save" onClick={() => setShowing(true)}>Save</button><button class="link" data-tip="share" onClick={() => void share()}>Share</button></Show></div>
        <p class="soft shared" role="status"><Show when={shared()}>{x => <>{x().said}<Show when={x().link}>{l => <input readonly aria-label="Link to this recipe" value={l()} onFocus={e => e.currentTarget.select()} />}</Show></>}</Show></p></div>
      <Knobs /><InIt /><Tools /><Recipe /><Sure /></main></Show></Show>
    <Picker choose={(l, how) => { setOpenRow(null); how === 'blend' ? S.blendWith(l) : S.open(l); enter(); }} /><Saved inside={inside()} enter={enter} /><Pantry /><Vibe enter={() => { setOpenRow(null); enter(); }} /><Guide enter={enter} /><Timers /><Tip /></>;
}
render(() => <App />, document.getElementById('app')!);
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !(e.target instanceof HTMLInputElement && e.target.type !== 'range') && !S.cook()) { e.preventDefault(); e.shiftKey ? S.redo() : S.undo(); } });

// Opens without a connection after the first visit. Left out while developing, where it would hide changes.
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}); });
