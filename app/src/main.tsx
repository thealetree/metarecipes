import '@fontsource-variable/familjen-grotesk';
import './style.css';
import { createMemo, createSignal, For, Index, Show, type JSX } from 'solid-js';
import { render } from 'solid-js/web';
import type { Id } from '../../packages/engine/src/index.ts';
import { allergens, bread, hands, INGREDIENTS, LANDMARKS, SOURCES, SURFACES, write } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import { Cook } from './Cook.tsx';
import { Knob } from './Knob.tsx';
import { glide, settled } from './motion.ts';
import * as S from './store.ts';
import { Timeline } from './Timeline.tsx';
import { amount, brief, FORM, grams, list, minutesFrom, nameOf, time } from './words.ts';

const FOOD = INGREDIENTS.map(x => `bread:${x}`), HOW = bread.controls.filter(c => c.toggle && !FOOD.includes(c.id)).map(c => c.id);
const [more, setMore] = createSignal(false), [adding, setAdding] = createSignal(false), [finding, setFinding] = createSignal(false), [openRow, setOpenRow] = createSignal<Id | null>(null), [making, setMaking] = createSignal(false);

function Knobs() {
  const one = (k: Id) => <Knob name={nameOf(k)} value={S.feel()[k]!} was={S.felt()[k]!} on={S.turned() === k} asked={S.turned() === k ? S.asked() : null} grab={() => S.grab(k)} pull={S.pull} release={() => S.release()} />;
  const rest = () => bread.traits.map(t => t.id).filter(k => !S.knobs().includes(k));
  return <section aria-label="How it feels">
    <div class="knobs"><For each={S.knobs()}>{one}</For></div>
    <Show when={more()}><div class="knobs extra"><For each={rest()}>{one}</For>
      <Knob name="Time available" value={S.toTime(S.state().timeCeiling)} was={S.toTime(S.before().timeCeiling)} on={S.turned() === 'time'} asked={S.turned() === 'time' ? S.asked() : null} show={v => brief(S.fromTime(v))} read={s => S.toTime(minutesFrom(s))} grab={S.grabTime} pull={S.pullTime} release={S.releaseTime} />
    </div></Show>
    <Status />
    <div class="links"><button class="link" disabled={!S.canUndo()} onClick={S.undo}>Undo</button><Show when={S.canRedo()}><button class="link" onClick={S.redo}>Redo</button></Show><Show when={S.canUndo()}><button class="link" onClick={S.reset}>Reset</button></Show>
      <button class="link" aria-expanded={more()} onClick={() => setMore(!more())}>{more() ? 'Fewer knobs' : 'More knobs'}</button><button class="link" onClick={S.surprise}>Surprise me</button></div>
  </section>;
}

/** One line under the knobs that always has something to say, so nothing below it jumps mid-drag. */
function Status() {
  const changed = createMemo(() => { const a = S.weighed(), b = S.weights(); return Object.keys(b).filter(k => a[k] !== undefined && b[k]! > .3).map(k => ({ k, r: Math.log(b[k]! / a[k]!) })).filter(x => Math.abs(x.r) > .04).sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, 2); });
  const line = () => { const p = S.problem(); if (p) return p.text; const n = S.notes()[0]; if (n) return `${nameOf(n.id)} is now ${amount(n.id, n.to)}. ${n.why}`;
    const c = changed(); if (S.turned() && c.length) return `${list(c.map(x => `${x.r > 0 ? 'more' : 'less'} ${nameOf(x.k).toLowerCase()}`)).replace(/^./, x => x.toUpperCase())}`; return S.turned() ? ' ' : 'Drag a knob sideways'; };
  const calm = settled(line, 90);
  return <div class="status">
    <p classList={{ soft: !S.problem() && !S.turned() && !S.notes().length }} role="status">{calm()}</p>
    <Show when={S.problem()}>{p => <button class="outline" onClick={() => S.fix(p().fix)}>{p().fixText}</button>}</Show>
    <Show when={S.thinking()}><p class="soft">Looking for a way further…</p></Show>
    <Show when={S.stuck()}>{x => <div class="stuck"><p><b>{nameOf(x().trait)} stops at {Math.round(S.feel()[x().trait]!)} with what’s in it.</b></p><p class="soft">{x().blockers[0]?.text}</p>
      <Show when={x().suggestions.length} fallback={<p class="soft">No single change gets it much further.</p>}>
        <ul class="rows"><For each={x().suggestions}>{g => <li><button class="row" onClick={() => S.take(g)}><span class="link">{list(g.toggles.map(t => `${t.on ? 'Add' : 'Leave out'} ${nameOf(t.id).toLowerCase()}`)).replace(/ and (Add|Leave)/g, (_, w) => ` and ${w.toLowerCase()}`)}</span><span class="soft">reaches {Math.round(g.reached)}{Math.abs(g.minutes) >= 5 ? `, ${time(Math.abs(g.minutes))} ${g.minutes > 0 ? 'longer' : 'shorter'}` : ''}</span></button></li>}</For></ul></Show></div>}</Show>
  </div>;
}

function Row(p: { id: Id }) {
  const c = S.controlOf(p.id), food = FOOD.includes(p.id);
  const v = glide(() => (food ? S.weights()[p.id] ?? 0 : S.state().amount[p.id]!), 15);
  const show = (x: number) => (food ? grams(x) : amount(p.id, x)), was = () => (food ? S.weighed()[p.id] : S.before().on[p.id] ? S.before().amount[p.id] : undefined), target = () => (food ? S.weights()[p.id] ?? 0 : S.state().amount[p.id]!);
  const moved = () => was() !== undefined && show(was()!) !== show(target()), locked = () => S.state().locks.includes(p.id), open = () => openRow() === p.id;
  const to = (x: number) => (c.log ? 1000 * Math.log(x / c.min) / Math.log(c.max / c.min) : 1000 * (x - c.min) / (c.max - c.min)), from = (n: number) => (c.log ? c.min * (c.max / c.min) ** (n / 1000) : c.min + n / 1000 * (c.max - c.min));
  return <li>
    <button class="row" aria-expanded={open()} onClick={() => setOpenRow(open() ? null : p.id)}><span>{c.name}{locked() ? <span class="soft"> · locked</span> : ''}</span><span class="was" classList={{ show: moved() }} aria-hidden={!moved()}>{moved() ? `was ${show(was()!)}` : ''}</span><b>{show(v())}</b></button>
    <Show when={open()}><div class="edit">
      <Show when={c.max > c.min * 1.02 || c.unit}><input type="range" min="0" max="1000" step="1" aria-label={c.name} aria-valuetext={show(target())} disabled={locked()} value={to(S.state().amount[p.id]!)} onInput={e => S.setAmount(p.id, from(+e.currentTarget.value))} onChange={S.doneAmount} /></Show>
      <div class="links left"><Show when={c.solve}><button class="link" aria-pressed={locked()} onClick={() => S.lock(p.id)}>{locked() ? 'Unlock' : 'Lock'}</button></Show><Show when={c.toggle}><button class="link" onClick={() => { setOpenRow(null); S.flip(p.id, false); }}>Leave it out</button></Show><Show when={food}><span class="soft">{amount(p.id, S.state().amount[p.id]!)} of the flour</span></Show></div>
    </div></Show>
  </li>;
}
function Choose(p: { name: string; k: string; options: [Id, string][] }) {
  return <li class="pick"><label><span>{p.name}</span><select aria-label={p.name} onChange={e => S.pick(p.k, e.currentTarget.value)}><For each={p.options}>{([v, n]) => <option value={v} selected={S.state().pick[p.k] === v}>{n}</option>}</For></select></label></li>;
}
const named = (x: Record<string, { name: string }>, ok: (id: string) => boolean = () => true) => Object.entries(x).filter(([k]) => ok(k)).map(([k, v]) => [k, v.name] as [Id, string]);

function InIt() {
  const on = (ids: Id[]) => createMemo(() => ids.filter(id => S.state().on[id]), [], { equals: (a, b) => a.join() === b.join() });
  const food = on(FOOD), how = on(HOW), wet = () => ['boil', 'steam', 'fry'].some(x => S.state().on[`bread:${x}`]), dry = () => ['bake', 'griddle'].some(x => S.state().on[`bread:${x}`]);
  const add = (id: Id) => { S.flip(id, true); setAdding(false); };
  // Kept to one line until asked for, so the page stays short.
  const gist = () => [...how().map(nameOf), dry() ? SOURCES[S.state().pick['source'] as keyof typeof SOURCES].name : ''].filter(Boolean).join(', ').toLowerCase();
  return <section><div class="head"><h2>What’s in it</h2><button class="link" aria-expanded={adding()} onClick={() => setAdding(!adding())}>{adding() ? 'Close' : '+ Add'}</button></div>
    <Show when={adding()}><div class="add"><h3>Ingredients</h3><div class="chips"><For each={FOOD.filter(id => !S.state().on[id])}>{id => <button class="outline" onClick={() => add(id)}>{nameOf(id)}</button>}</For></div><h3>Techniques</h3><div class="chips"><For each={HOW.filter(id => !S.state().on[id])}>{id => <button class="outline" onClick={() => add(id)}>{nameOf(id)}</button>}</For></div></div></Show>
    <ul class="rows"><For each={food()}>{id => <Row id={id} />}</For></ul>
    <ul class="rows last"><li><button class="row how" aria-expanded={making()} onClick={() => setMaking(!making())}><span>How it’s made</span><span class="soft">{making() ? 'Close' : gist()}</span></button></li></ul>
    <Show when={making()}><ul class="rows inner"><Choose name="Shape" k="form" options={Object.entries(FORM)} /><For each={how()}>{id => <Row id={id} />}</For><Row id="bread:thick" /><Show when={dry()}><Row id="bread:dark" /></Show>
      <Show when={dry()}><Choose name="Heat" k="source" options={named(SOURCES)} /><Choose name="Cooked on" k="surface" options={named(SURFACES)} /></Show>
      <Show when={wet()}><Choose name="Pot heat" k="burner" options={[...named(SOURCES, k => SOURCES[k as keyof typeof SOURCES].open), ['none', 'None']]} /></Show><Row id="bread:room" /><Row id="bread:altitude" /></ul></Show>
  </section>;
}

function Recipe() {
  const [openSteps, setOpenSteps] = createSignal<ReadonlySet<number>>(new Set([0]));
  // Words wait for a pause in the drag; weights and times above keep moving.
  const calm = settled(S.state, 160), steps = createMemo(() => (bread.problem(calm()) ? [] : write(calm())), [], { equals: false });
  const live = createMemo(() => (S.problem() ? [] : write(S.state()))), all = () => openSteps().size >= steps().length;
  const clock = () => new Date(Date.now() + S.minutes() * 6e4), days = () => { const a = new Date(), b = clock(); return Math.round((+new Date(b.getFullYear(), b.getMonth(), b.getDate()) - +new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); };
  const bold = (s: string): JSX.Element => s.split(/(\d[\d,.]*(?: to \d+)? ?(?:g|mm|minutes?|hours?|seconds|°F)\b|\d+°F)/).map((x, i) => (i % 2 ? <b>{x.replace(' ', '\u00a0')}</b> : x));
  const flip = (i: number) => { const n = new Set(openSteps()); n.has(i) ? n.delete(i) : n.add(i); setOpenSteps(n); };
  return <section><div class="head"><h2>Recipe</h2><Show when={!S.problem()}><button class="link" onClick={() => setOpenSteps(all() ? new Set([0]) : new Set(steps().map((_, i) => i)))}>{all() ? 'Close steps' : 'Open all steps'}</button></Show></div>
    <Show when={!S.problem()} fallback={<p class="soft">There’s no recipe until that’s fixed: {S.problem()!.text}</p>}>
      <p class="when">Start now, eat {days() === 1 ? 'tomorrow at ' : days() > 1 ? `${clock().toLocaleDateString([], { weekday: 'long' })} at ` : 'at '}{clock().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
      <p class="soft total">{time(S.minutes())}, about {time(hands(S.state()))} hands-on</p>
      <Timeline steps={live()} />
      <ol class="rows steps"><Index each={steps()}>{(s, i) => <li><button class="row" aria-expanded={openSteps().has(i)} onClick={() => flip(i)}><span class="n">{i + 1}</span><span classList={{ strong: openSteps().has(i) }}>{s().title}</span><span class="soft">{s().minutes >= .5 ? time(s().minutes) : ''}</span></button>
        <Show when={openSteps().has(i)}><div class="say"><p>{bold(s().text)}</p><p class="soft">{s().cue}</p><For each={s().safety}>{x => <p class="care">{x}</p>}</For></div></Show></li>}</Index></ol>
      <button class="solid" onClick={() => { S.startCooking(); scrollTo(0, 0); }}>Start cooking</button>
      <p class="soft center">Contains {list(allergens(calm()))}.</p>
    </Show></section>;
}

function App() {
  const label = createMemo(() => S.name()), about = settled(() => label().about, 120);
  return <Show when={!S.cook()} fallback={<Cook />}><header><span class="brand">MetaBread</span><button class="plain" aria-expanded={finding()} onClick={() => setFinding(!finding())}>{finding() ? 'Close' : 'Find'}</button></header>
    <main><Show when={finding()}><nav aria-label="Foods" class="chips center"><For each={LANDMARKS}>{l => <button class="outline" onClick={() => { S.open(l); setFinding(false); setOpenRow(null); }}>{l.name.replace(/^./, x => x.toUpperCase())}</button>}</For></nav></Show>
      <div class="hero"><h1>{label().l.name.replace(/^./, x => x.toUpperCase())}</h1><p class="soft">{about()}</p><Art state={S.state()} feel={S.feel()} label={`${label().l.name}, ${about()}`} /></div>
      <Knobs /><div class="columns"><InIt /><Recipe /></div>
      <details class="sure"><summary>How sure is this?</summary><p>The starting recipes come from tested sources, and the safety rules from official ones. The knob scores are estimates: they follow what’s known about flour, but no one has baked every mix. Trust your eyes over the clock.</p></details></main></Show>;
}
render(() => <App />, document.getElementById('app')!);
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !(e.target instanceof HTMLInputElement && e.target.type !== 'range') && !S.cook()) { e.preventDefault(); e.shiftKey ? S.redo() : S.undo(); } });
