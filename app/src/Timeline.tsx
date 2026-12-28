import { createSignal, Index, Show } from 'solid-js';
import type { write } from '../../packs/bread/src/index.ts';
import { glide } from './motion.ts';
import * as S from './store.ts';
import { bread } from '../../packs/bread/src/index.ts';
import { time } from './words.ts';

type Step = ReturnType<typeof write>[number];
export const stage = (s: Step) => (s.id === 'cool' || s.id === 'chill' || s.id === 'cold' ? 'cool' : ['cook', 'covered', 'boil', 'steam', 'heat'].includes(s.id) ? 'cooking' : s.wait ? 'rise' : 'work');
/** Widths follow the square root of time, so three minutes still shows next to a day. Point at a part to lift it and see what it is. */
export function Timeline(p: { steps: Step[]; now?: number; edit?: boolean }) {
  const [up, setUp] = createSignal<number | null>(null), [held, setHeld] = createSignal(false);
  let box!: HTMLDivElement;
  const at = () => (up() === null ? undefined : p.steps[up()!]);
  // Centered over its part, but never past either end.
  const left = () => { const n = up(); if (n === null) return '0px'; const s = box.querySelectorAll<HTMLElement>('.seg')[n]; if (!s) return '0px'; const w = Math.min(300, box.clientWidth); return `${Math.max(0, Math.min(box.clientWidth - w, s.offsetLeft + s.offsetWidth / 2 - w / 2))}px`; };
  const close = () => { setUp(null); setHeld(false); };
  /** The wait or cook time this part stands for, when it can be changed by itself. */
  const dial = () => { const s = at(); if (!s || !p.edit) return; const id = bread.plan(S.state()).find(x => x.id === s.id)?.sets.find(x => ['min', 'h'].includes(S.controlOf(x).unit)); return id && S.state().on[id] ? S.controlOf(id) : undefined; };
  const toN = (v: number) => { const c = dial()!; return 1000 * Math.log(v / c.min) / Math.log(c.max / c.min); };
  return <div ref={box} class="timeline" role="group" aria-label="Timeline" onPointerLeave={e => e.pointerType === 'mouse' && !held() && close()} onFocusOut={e => !box.contains(e.relatedTarget as Node | null) && close()} onKeyDown={e => e.key === 'Escape' && close()}>
    <Index each={p.steps}>{(s, i) => { const w = glide(() => Math.sqrt(Math.max(1, s().minutes)), 14); return <button class="seg" classList={{ now: p.now === i, up: up() === i }} style={{ 'flex-grow': w() }} aria-label={`${i + 1}. ${s().title}, ${time(s().minutes)}`} aria-expanded={up() === i}
      onPointerEnter={e => e.pointerType === 'mouse' && !held() && setUp(i)} onFocus={e => e.currentTarget.matches(':focus-visible') && setUp(i)} onClick={() => { if (held() && up() === i) close(); else { setUp(i); setHeld(true); } }}><i class={stage(s())}>{i + 1}</i></button>; }}</Index>
    <Show when={at()}>{s => <div class="tip" style={{ left: left() }}><b><span>{s().title}</span><span>{time(s().minutes)}</span></b><span class="soft">{s().wait ? 'Hands off' : 'Hands on'}. {s().cue}</span>
      <Show when={dial()}>{c => <input type="range" min="0" max="1000" aria-label={`${s().title} time`} aria-valuetext={time(s().minutes)} value={toN(S.state().amount[c().id]!)} onPointerDown={() => setHeld(true)} onInput={e => S.setAmount(c().id, c().min * (c().max / c().min) ** (+e.currentTarget.value / 1000))} onChange={S.doneAmount} />}</Show></div>}</Show>
  </div>;
}
