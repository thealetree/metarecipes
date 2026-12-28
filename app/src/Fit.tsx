import { createMemo, For, Show } from 'solid-js';
import { bread, room, type Room } from '../../packs/bread/src/index.ts';
import { fits } from './pantry.ts';
import { settled } from './motion.ts';
import * as S from './store.ts';
import { time } from './words.ts';

/** Offers a better pan, batches or a smaller recipe when the dough and the pan don't suit each other. It waits until the knob is let go. */
export function Fit() {
  const now = createMemo<Room | null>(old => { if (S.dragging()) return old; const r = room(S.state()), offers = r?.offers.filter(o => fits(o.state, S.state())) ?? []; return r && offers.length ? { ...r, offers } : null; }, null), calm = settled(now, 260);
  // The words stay while it folds away.
  const last = createMemo<Room | null>(old => calm() ?? old, null);
  const more = (m: number) => (Math.abs(m) < 1 ? '' : m > 0 ? `${time(m)} more` : `${time(-m)} sooner`);
  return <div class="fits" classList={{ open: !!calm() }} inert={!calm()}><div><Show when={last()}>{r => <div class="fitbox" role="group" aria-label="Pan and batches"><p aria-live="polite">{r().text}</p>
    <div class="chips center"><For each={r().offers}>{o => <button class="outline" data-tip={`fit:${o.id}`} onClick={() => S.take(o.state)}>{o.name}<Show when={more(bread.minutes(o.state) - S.minutes())}>{x => <span class="soft"> {x()}</span>}</Show></button>}</For></div></div>}</Show></div></div>;
}
