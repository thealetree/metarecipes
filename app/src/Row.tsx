import { createSignal, onCleanup, Show } from 'solid-js';
import type { Id } from '../../packages/engine/src/index.ts';
import { FLOURS, INGREDIENTS } from '../../packs/bread/src/index.ts';
import { stock, strict } from './pantry.ts';
import { glide } from './motion.ts';
import * as S from './store.ts';
import { units } from './units.ts';
import { amount, lid, weight } from './words.ts';

export const FOOD = INGREDIENTS.map(x => `bread:${x}`);
const FLOUR: Id[] = FLOURS.map(x => `bread:${x}`);
export const [openRow, setOpenRow] = createSignal<Id | null>(null);
/** One amount, with less, more and take it out always in reach. Its name opens a slider and a lock. */
export function Row(p: { id: Id }) {
  const c = S.controlOf(p.id), food = FOOD.includes(p.id);
  const v = glide(() => (food ? S.weights()[p.id] ?? 0 : S.state().amount[p.id]!), 15);
  const show = (x: number, s = S.state()) => (food ? weight(x, p.id) : p.id === 'bread:lid' ? lid(s, x) : amount(p.id, x)), was = () => (food ? S.weighed()[p.id] : S.before().on[p.id] ? S.before().amount[p.id] : undefined), target = () => (food ? S.weights()[p.id] ?? 0 : S.state().amount[p.id]!);
  const moved = () => was() !== undefined && show(was()!, S.before()) !== show(target()), locked = () => S.state().locks.includes(p.id), open = () => openRow() === p.id;
  const to = (x: number) => (c.log ? 1000 * Math.log(x / c.min) / Math.log(c.max / c.min) : 1000 * (x - c.min) / (c.max - c.min)), from = (n: number) => (c.log ? c.min * (c.max / c.min) ** (n / 1000) : c.min + n / 1000 * (c.max - c.min));
  // With one flour there is nothing to trade it against: it is always all of the flour.
  const only = () => FLOUR.includes(p.id) && FLOUR.filter(x => S.state().on[x]).length < 2;
  const still = () => only() || locked() || c.max <= c.min * 1.02;
  const [holding, setHolding] = createSignal(0);
  let timer = 0;
  /** One small, round step in whatever is shown: grams, minutes, hours, degrees. */
  const step = (dir: number) => {
    const now = S.state().amount[p.id]!;
    if (c.unit === '°F' && units().heat === 'C') { const by = p.id === 'bread:room' ? 1 : 5, at = (now - 32) / 1.8 / by; S.setAmount(p.id, (dir > 0 ? Math.floor(at + 1.01) : Math.ceil(at - 1.01)) * by * 1.8 + 32); return; }
    const seen = food ? target() : now, size = food ? (seen < 9.95 ? .5 : seen < 60 ? 2 : seen < 200 ? 5 : 10) : c.unit === '°F' ? 5 : c.unit === 'ft' ? 500 : c.unit === '%' || p.id === 'bread:lid' ? 5 : c.unit === 'h' ? 1 : seen < 10 ? c.max <= 6 ? .5 : 1 : seen < 60 ? 5 : 15;
    const small = food && seen < 3 ? .1 : size, next = Math.max(small, dir > 0 ? Math.floor(seen / small + 1.001) * small : Math.ceil(seen / small - 1.001) * small);
    S.setAmount(p.id, food ? now * next / Math.max(.01, seen) : next);
  };
  const stop = () => { clearTimeout(timer); if (holding()) { setHolding(0); S.doneAmount(); } };
  const press = (dir: number) => { stop(); setHolding(dir); step(dir); const again = () => { step(dir); timer = window.setTimeout(again, 110); }; timer = window.setTimeout(again, 420); };
  onCleanup(stop);
  // Press and hold to keep going. A key press counts as one step.
  const Step = (q: { dir: 1 | -1 }) => <button class="step" disabled={still()} data-tip={q.dir > 0 ? 'plus' : 'minus'} aria-label={`${q.dir > 0 ? 'More' : 'Less'} ${c.name.toLowerCase()}`} onPointerDown={e => { if (!e.button) press(q.dir); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onClick={e => { if (!e.detail) { step(q.dir); S.doneAmount(); } }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={q.dir > 0 ? 'M12 5v14M5 12h14' : 'M5 12h14'} /></svg></button>;
  return <li><div class="line">
    <button class="row" data-tip={p.id} aria-expanded={open()} onClick={() => setOpenRow(open() ? null : p.id)}><span>{c.name}{locked() ? <span class="soft"> · locked</span> : ''}{absent(p.id) ? <span class="soft lackrow">not in pantry</span> : ''}<span class="was" classList={{ show: moved() }} aria-hidden={!moved()}>{moved() ? `was ${show(was()!, S.before())}` : ''}</span></span></button>
    <Step dir={-1} /><b>{show(v())}</b><Step dir={1} />
    <Show when={c.toggle && !only()} fallback={<span class="step" />}><button class="step out" data-tip="out" aria-label={`Take out ${c.name.toLowerCase()}`} onClick={() => { if (open()) setOpenRow(null); S.flip(p.id, false); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button></Show></div>
    <Show when={open()}><div class="edit">
      <Show when={c.max > c.min * 1.02 || c.unit}><input type="range" min="0" max="1000" step="1" aria-label={c.name} aria-valuetext={show(target())} disabled={locked()} value={to(S.state().amount[p.id]!)} onInput={e => S.setAmount(p.id, from(+e.currentTarget.value))} onChange={S.doneAmount} /></Show>
      <div class="links left"><Show when={c.solve}><button class="link" data-tip="lock" aria-pressed={locked()} onClick={() => S.lock(p.id)}>{locked() ? 'Unlock' : 'Lock'}</button></Show><Show when={food}><span class="soft">{amount(p.id, S.state().amount[p.id]!)} of the flour</span></Show></div>
    </div></Show>
  </li>;
}
/** Something not in the recipe that belongs next to what is, one click from going in. */
/** With the pantry in use: an ingredient that isn't in it. */
export const absent = (id: Id) => strict() && id !== 'bread:water' && FOOD.includes(id) && !stock().has(id === 'bread:topOil' ? 'bread:oil' : id);
export function Ghost(p: { id: Id }) {
  const name = () => S.controlOf(p.id).name;
  return <li><button class="row ghost" data-tip={p.id} aria-label={`Put in ${name().toLowerCase()}`} onClick={() => S.flip(p.id, true)}><span>{name()}</span><span class="put" aria-hidden="true">Put in</span></button></li>;
}
