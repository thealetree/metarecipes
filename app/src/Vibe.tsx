import { createEffect, createMemo, createSignal, For, on, Show } from 'solid-js';
import type { Id } from '../../packages/engine/src/index.ts';
import { bread, tune, vibe, type Landmark, type Vibe as Wish } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import { Knob } from './Knob.tsx';
import { settled } from './motion.ts';
import * as P from './pantry.ts';
import * as S from './store.ts';
import * as T from './taste.ts';
import { brief, cap, minutesFrom, nameOf, time } from './words.ts';

export const [vibing, setVibing] = createSignal(false);
const KNOBS: Id[] = ['chewiness', 'crispness', 'airiness', 'flakiness', 'sweetness', 'tanginess', 'richness', 'thickness'];
const NONE: Wish = { feel: {}, minutes: null };
// Kept while the page is open, so stepping out to look at a recipe doesn't lose the knobs.
const [wish, setWish] = createSignal<Wish>(NONE), [mine, setMine] = createSignal<Landmark | null>(null);

/** Say how it should turn out, see what food that is, then step into the recipe. */
export function Vibe(p: { enter: () => void }) {
  let box!: HTMLDialogElement;
  const close = () => setVibing(false);
  createEffect(on(vibing, now => { if (now) { if (!box.open) box.showModal(); } else box.close(); }));
  return <dialog ref={box} class="vibe" aria-label="Choose a vibe" onClose={close} onClick={e => e.target === box && close()}><Show when={vibing()}><Inside enter={p.enter} close={close} /></Show></dialog>;
}

function Inside(p: { enter: () => void; close: () => void }) {
  const [held, setHeld] = createSignal<Id | null>(null);
  const foods = () => { const k = P.kitchen(); return k?.foods.size ? k.foods : null; };
  const found = createMemo(() => vibe(bread, wish(), foods())!);
  /** The closest food, or another near one chosen instead. */
  const made = createMemo(() => { const f = found(), l = mine(), m = l && f.others.find(o => o.l === l); return m ? { l: m.l, state: tune(bread, m, wish()) } : f.best; });
  const near = createMemo(() => [found().best, ...found().others].filter(m => m.l !== made().l).slice(0, 3));
  const feel = createMemo(() => bread.measure(made().state)), mins = createMemo(() => bread.minutes(made().state));
  const count = () => Object.keys(wish().feel).length + (wish().minutes === null ? 0 : 1);
  const want = (k: Id, v: number | null) => { setMine(null); setWish(w => {
    if (k === 'time') return { ...w, minutes: v === null ? null : S.fromTime(v) };
    const feel = { ...w.feel }; if (v === null) delete feel[k]; else feel[k] = T.asked(k, v); return { ...w, feel }; }); };
  /** The furthest it falls short, in words. */
  const short = () => {
    const w = wish(), worst = Object.entries(w.feel).map(([k, v]) => ({ k, to: T.felt(k, v), at: T.felt(k, feel()[k]!) })).sort((a, b) => Math.abs(b.at - b.to) - Math.abs(a.at - a.to))[0];
    if (w.minutes !== null && mins() > w.minutes * 1.05) return `This is as close as it gets. It needs ${time(5 * Math.ceil(mins() / 5))}.`;
    return worst && Math.abs(worst.at - worst.to) > 7 ? `This is as close as it gets. ${nameOf(worst.k)} comes out at ${Math.round(worst.at)}, not ${Math.round(worst.to)}.` : 'The knobs you haven’t set follow along.';
  };
  const hint = settled(() => (count() ? short() : 'Turn any knob to start.')), said = settled(() => made().l.name, 60);
  const go = () => { const s = made().state, set = Object.keys(wish().feel); S.openMade(s, null, [...new Set([...set, ...made().l.knobs])].slice(0, 6)); p.close(); p.enter(); scrollTo(0, 0); };
  const pin = (k: Id, at: () => number, on: () => boolean) => ({ pinned: on(), pin: () => want(k, on() ? null : at()), pinSays: on() ? `Let ${nameOf(k).toLowerCase()} follow along` : `Keep ${nameOf(k).toLowerCase()} here` });
  const one = (k: Id) => { const set = () => wish().feel[k] !== undefined, at = () => T.felt(k, wish().feel[k] ?? feel()[k]!);
    return <Knob name={nameOf(k)} tip={k} value={at()} was={at()} on={held() === k} asked={null} grab={() => setHeld(k)} pull={v => want(k, v)} release={() => setHeld(null)} {...pin(k, at, set)} />; };
  const clock = () => S.toTime(wish().minutes ?? mins());
  return <><div class="top"><div class="head"><h2>Choose a vibe</h2><button class="link" onClick={p.close}>Close</button></div></div>
    <div class="mix">
      <div class="got"><Art state={made().state} feel={feel()} look={made().l.look} label="" /><p class="what" aria-live="polite">{cap(said())}</p><p class="soft">{time(5 * Math.round(mins() / 5))}</p></div>
      <div class="dials"><p class="soft hintline" role="status">{hint()}</p><div class="knobs"><For each={KNOBS}>{one}</For>
        <Knob name="Time available" tip="time" value={clock()} was={clock()} on={held() === 'time'} asked={null} show={v => brief(S.fromTime(v))} read={s => S.toTime(minutesFrom(s))} grab={() => setHeld('time')} pull={v => want('time', v)} release={() => setHeld(null)} {...pin('time', clock, () => wish().minutes !== null)} /></div>
        <div class="near"><Show when={count()}><span class="soft">Also close</span><div class="chips"><For each={near()}>{m => <button class="outline" onClick={() => setMine(m.l)}>{cap(m.l.name)}</button>}</For></div></Show></div></div>
      <div class="take"><button class="solid" onClick={go}>Make {made().l.name}</button><button class="link" disabled={!count()} onClick={() => { setWish(NONE); setMine(null); }}>Start over</button></div>
    </div></>;
}
