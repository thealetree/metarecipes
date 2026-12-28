import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { BASICS, bread, FOODSTUFF, foodNamed, HEATS, LANDMARKS, lacks, PANS, stockName, wants, within } from '../../packs/bread/src/index.ts';
import type { Id } from '../../packages/engine/src/index.ts';
import { settled } from './motion.ts';
import * as P from './pantry.ts';
import * as S from './store.ts';
import { list } from './words.ts';

export const [stocking, setStocking] = createSignal(false);
const low = (id: Id) => { const n = stockName(bread, id); return /^[A-Z][a-z]/.test(n) ? n.replace(/^./, x => x.toLowerCase()) : n; };
export const names = (ids: Id[]) => list(ids.map(low)).replace('dutch oven', 'Dutch oven');

/** Tap what you have. Everything that offers or changes something then keeps to it. */
export function Pantry() {
  let box!: HTMLDialogElement;
  const close = () => setStocking(false);
  createEffect(() => { if (stocking()) { if (!box.open) box.showModal(); } else box.close(); });
  const Group = (p: { name: string; ids: Id[] }) => <><h3>{p.name}</h3><div class="chips" role="group" aria-label={p.name}><For each={p.ids}>{id => <button class="outline" aria-pressed={P.stock().has(id)} onClick={() => P.have(id, !P.stock().has(id))}>{stockName(bread, id)}</button>}</For></div></>;
  const best = () => P.within().next[0];
  return <dialog ref={box} aria-label="Your pantry" onClose={close} onClick={e => e.target === box && close()}><Show when={stocking()}>
    <div class="top"><div class="head"><h2>Your pantry</h2><button class="link" onClick={close}>Close</button></div>
      <label class="only"><input type="checkbox" checked={P.strict()} onChange={e => P.use(e.currentTarget.checked)} /><span><b>Only use what I have</b><span class="soft">Knobs, foods and suggestions keep to what’s marked below.</span></span></label>
      <p class="reach" role="status">You can make {P.within().can.size} of {LANDMARKS.length} foods.<Show when={best()}>{b => <> <button class="link" onClick={() => P.have(b().id, true)}>Add {low(b().id)}</button> for {b().opens.length} more, like {foodNamed(bread, b().opens[0]!).name}.</>}</Show></p>
      <Show when={P.trouble()}><p class="soft">This can’t be saved here, so it lasts until you close the page.</p></Show></div>
    <div class="scroll"><Group name="Ingredients" ids={FOODSTUFF} /><Group name="Heat" ids={HEATS} /><Group name="Pans and pots" ids={PANS} />
      <div class="links files"><button class="link" onClick={() => P.haveOnly(P.EVERYTHING)}>I have it all</button><button class="link" onClick={() => P.haveOnly(BASICS)}>Just the basics</button></div></div>
  </Show></dialog>;
}

/** When a recipe asks for something that isn't there: swap it, or say it's there after all. Waits until a knob is let go. */
export function Short() {
  const now = createMemo<Id[]>(old => (S.dragging() ? old : P.strict() ? lacks(S.state(), P.stock()) : []), []), calm = settled(now, 200);
  const made = createMemo(() => (calm().length && !S.problem() ? within(bread, S.state(), P.stock()) : null));
  return <Show when={calm().length}><div class="advice short" role="group" aria-label="Missing from your pantry"><p>You don’t have {names(calm())}.<Show when={!made() && !S.problem()}> <span class="soft">Nothing you have can stand in for {calm().length > 1 ? names(wants(bread, S.state(), P.stock())) : 'it'}.</span></Show></p>
    <Show when={made()}>{m => <button class="outline" data-tip="swap" onClick={() => S.takeSwaps(m())}>Use {names([...new Set(m().swaps.filter(w => w.to).map(w => w.to!))]) || 'less'} instead</button>}</Show><button class="link" data-tip="haveit" onClick={() => P.haveOnly([...P.stock(), ...calm()])}>I have {calm().length > 1 ? 'them' : 'it'}</button></div></Show>;
}
