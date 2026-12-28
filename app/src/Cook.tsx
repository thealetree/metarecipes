import { createMemo, createSignal, For, Show } from 'solid-js';
import { accept, onStep, slipAmount, slipControl, undo, type Choice, type Id, type State } from '../../packages/engine/src/index.ts';
import { bread, room, write } from '../../packs/bread/src/index.ts';
import { controlOf, cook, keepCooking } from './store.ts';
import { units } from './units.ts';
import { amount, list, nameOf, say, time, weight } from './words.ts';
import { Rate } from './Log.tsx';
import { Timeline } from './Timeline.tsx';
import { lit, startTimer, timers } from './Timers.tsx';

const TITLE = { match: 'Match it', topUp: 'Top it up', adjust: 'Adjust what’s left', leave: 'Leave it' };
/** Cooking, one step at a time, with a way to fix whatever goes differently. */
export function Cook() {
  const x = () => cook()!, steps = createMemo(() => write(x().now, say())), step = () => steps()[Math.min(x().step, steps().length - 1)]!;
  const orig = createMemo(() => bread.grams(x().recipe)), now = createMemo(() => bread.grams(x().now));
  const [ticked, setTicked] = createSignal<ReadonlySet<Id>>(new Set<Id>());
  const [slip, setSlip] = createSignal<{ id: Id; planned: number; actual: number } | null>(null);
  const move = (d: number) => { setTicked(new Set<Id>()); keepCooking(onStep(x(), x().step + d)); scrollTo(0, 0); };
  // Worth timing: anything with a real wait or time on the heat. When cooking goes by look, it rings early, as a nudge to check.
  const timed = () => { const s = step(), m = s.id === 'heat' ? 0 : s.id === 'cook' ? s.minutes * .9 : s.minutes; return (s.wait || ['cook', 'covered', 'boil', 'steam', 'knead', 'whip'].includes(s.id)) && m >= .25 ? (m < 1 ? m : Math.round(m)) : null; };
  // What else can go differently: how long a wait ran, or how hot the oven really was.
  const other = () => { const p = bread.plan(x().now)[x().step]; return p?.sets.find(id => ['min', 'h', '°F'].includes(controlOf(id).unit)); };
  const [over, setOver] = createSignal(false);
  return <main class="cook"><Show when={!over()} fallback={<Rate state={x().now} done={() => { keepCooking(null); scrollTo(0, 0); }} />}>
    <Show when={slip()} fallback={<>
      <div class="bar"><button class="link" onClick={() => keepCooking(null)}>Close</button><span class="soft">Step {x().step + 1} of {steps().length}</span></div>
      <Timeline steps={steps()} now={x().step} />
      <h1>{step().title}</h1>
      <p class="lead">{step().text}</p><p class="soft">{step().cue}</p>
      <For each={step().safety}>{s => <p class="care">{s}</p>}</For>
      <Show when={timed()}>{m => <Show when={!timers().some(t => t.name === step().title)} fallback={<p class="soft hint">The timer is running below.</p>}><button class="outline clock" data-tip="timer" onClick={() => startTimer(step().title, m())}>Start a {time(m())} timer</button></Show>}</Show>
      <Show when={(step().heatIn ?? 0) >= 2 && !timers().some(t => t.name === 'Start the heat')}><button class="link" data-tip="timer" onClick={() => startTimer('Start the heat', Math.round(step().heatIn!))}>Remind me to start the heat</button></Show>
      <Show when={step().uses.length}><ul class="rows">
        <For each={step().uses}>{u => <li class="tick"><label><input type="checkbox" checked={ticked().has(u.id)} onChange={e => { const n = new Set(ticked()); e.currentTarget.checked ? n.add(u.id) : n.delete(u.id); setTicked(n); }} /><span>{u.name}</span></label>
          <Show when={Math.abs(u.grams - orig()[u.id]!) > .05}><span class="was">was {weight(orig()[u.id]!, u.id)}</span></Show>
          <button class="weight" aria-label={`${u.name}, ${weight(u.grams, u.id)}. Tap if a different amount went in`} onClick={() => setSlip({ id: u.id, planned: now()[u.id]!, actual: now()[u.id]! })}>{weight(u.grams, u.id)}</button></li>}</For>
      </ul><p class="soft hint">Too much or too little went in? Tap the amount.</p></Show>
      <Show when={other()}>{id => <button class="link" onClick={() => setSlip({ id: id(), planned: x().now.amount[id()]!, actual: x().now.amount[id()]! })}>{controlOf(id()).unit === '°F' ? 'Hotter or cooler than planned?' : 'Took longer or shorter?'}</button>}</Show>
      <Show when={x().actual.length}><p class="hint">Recipe updated for {list(x().actual.map(a => nameOf(a.id).toLowerCase()))}. <button class="link" onClick={() => keepCooking(undo(x()))}>Undo</button></p></Show>
      <div class="next"><button class="solid" onClick={() => (x().step + 1 < steps().length ? move(1) : (setOver(true), scrollTo(0, 0)))}>{x().step + 1 < steps().length ? `Next: ${steps()[x().step + 1]!.title.toLowerCase()}` : 'Done'}</button>
        <Show when={x().step}><button class="link" onClick={() => move(-1)}>Back a step</button></Show><Show when={lit()}><p class="soft hint">Your screen will stay on.</p></Show></div>
    </>}>{s => <Slip id={s().id} planned={s().planned} close={() => setSlip(null)} />}</Show></Show>
  </main>;
}

function Slip(p: { id: Id; planned: number; close(): void }) {
  const id = p.id, planned = p.planned, weighed = bread.grams(cook()!.now)[id] !== undefined;
  const [actual, setActual] = createSignal(planned), [kind, setKind] = createSignal<Choice['kind'] | null>(null);
  const show = (v: number) => (weighed ? weight(v, id) : amount(id, v));
  const jump = weighed ? (planned < 10 ? .5 : planned < 60 ? 1 : 5) : controlOf(id).unit === '°F' ? (units().heat === 'C' ? 9 : 5) : planned > 60 ? 10 : planned > 15 ? 5 : 1;
  const choices = createMemo(() => (weighed ? slipAmount(bread, cook()!, id, actual()) : slipControl(bread, cook()!, id, actual())).filter(() => Math.abs(actual() - planned) > jump * .01));
  const chosen = () => choices().find(c => c.kind === kind()) ?? choices()[0];
  const shifts = (c: Choice) => Object.entries(c.shift).filter(([k, d]) => Math.abs(d) >= 3 && k !== 'effort').sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([k, d]) => `${nameOf(k).toLowerCase()} ${d > 0 ? 'up' : 'down'} ${Math.round(Math.abs(d))}`);
  const says = (c: Choice) => { const add = Object.entries(c.add).filter(([, g]) => g >= .05).map(([k, g]) => `${weight(g, k)} more ${nameOf(k).toLowerCase()}`); const m = bread.minutes(c.state) - bread.minutes(cook()!.now), bits: string[] = [];
    if (add.length) bits.push(`Put in ${list(add)}.`); else if (c.kind === 'leave') bits.push('Change nothing else.');
    if (c.kind === 'adjust') { const a = cook()!.now.amount, ch = bread.controls.filter(q => q.id !== id && c.state.on[q.id] && !(q.id in bread.grams(c.state)) && amount(q.id, a[q.id]!) !== amount(q.id, c.state.amount[q.id]!)).map(q => `${q.name.toLowerCase()} ${amount(q.id, c.state.amount[q.id]!)}`); bits.push(ch.length ? `Later steps change: ${list(ch)}.` : 'Later steps change slightly.'); }
    if (Math.abs(m) >= 1) bits.push(`${time(Math.abs(m))} ${m > 0 ? 'longer' : 'shorter'} overall.`); return bits.join(' '); };
  const tight = (s: State) => { const r = room(s); return r?.kind === 'over' ? ` ${r.text} The baking step says what to do.` : ''; };
  const result = (c: Choice) => { if (c.beyond.length) return `This is far outside a normal recipe, so there’s no telling how it will turn out.`; const s = shifts(c); return s.length ? `${s[0]![0]!.toUpperCase()}${list(s).slice(1)}.` : c.bigger > 1.02 ? `Same food, ${Math.round((c.bigger - 1) * 100)}% bigger.${tight(c.state)}` : 'It should turn out the same.'; };
  return <div class="slip">
    <div class="bar"><button class="link" onClick={p.close}>Cancel</button></div>
    <h1 class="ask">{weighed ? `How much ${nameOf(id).toLowerCase()} went in?` : controlOf(id).unit === '°F' ? 'How hot was it really?' : 'How long did it really take?'}</h1>
    <div class="stepper"><button aria-label="Less" onClick={() => setActual(v => Math.max(0, v - jump))}>−</button><output aria-live="polite">{show(actual())}</output><button aria-label="More" onClick={() => setActual(v => v + jump)}>+</button></div>
    <Show when={choices().length} fallback={<p class="soft center">Change it to what really happened.</p>}>
      <h2>No problem. Pick one.</h2>
      <div role="radiogroup" aria-label="How to fix it"><For each={choices()}>{c => <label class="choice"><input type="radio" name="fix" checked={chosen() === c} onChange={() => setKind(c.kind)} /><span><b>{TITLE[c.kind]}</b><span>{says(c)}</span><span class="soft">{result(c)}</span></span></label>}</For></div>
      <button class="solid" onClick={() => { keepCooking(accept(cook()!, chosen()!, id, actual())); p.close(); }}>Update the recipe</button>
    </Show>
  </div>;
}
