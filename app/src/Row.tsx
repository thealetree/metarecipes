import { createSignal, Show } from 'solid-js';
import type { Id } from '../../packages/engine/src/index.ts';
import { INGREDIENTS } from '../../packs/bread/src/index.ts';
import { glide } from './motion.ts';
import * as S from './store.ts';
import { amount, grams } from './words.ts';

export const FOOD = INGREDIENTS.map(x => `bread:${x}`);
export const [openRow, setOpenRow] = createSignal<Id | null>(null);
/** One amount. Tap it to change it, lock it or leave it out. */
export function Row(p: { id: Id }) {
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
