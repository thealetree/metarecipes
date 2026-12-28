import { createEffect, onCleanup, onMount, Show } from 'solid-js';
import * as S from './store.ts';
import { nameOf } from './words.ts';

/** A small card by a knob that was let go at its limit, saying why it went no further. */
export function Beyond(p: { edge: S.Edge }) {
  let box!: HTMLDivElement;
  const shut = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('.beyond, .dial'))) S.setEdge(null); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') S.setEdge(null); };
  onMount(() => { addEventListener('pointerdown', shut); addEventListener('keydown', esc); });
  onCleanup(() => { removeEventListener('pointerdown', shut); removeEventListener('keydown', esc); });
  // Centered under its knob, or over it when there's no room below, and never off the edge of the screen.
  createEffect(() => { p.edge; box.style.setProperty('--nudge', '0px'); box.classList.remove('over'); const knob = box.parentElement!.getBoundingClientRect(), tall = box.offsetHeight + 20; box.classList.toggle('over', knob.bottom + tall > innerHeight && knob.top - tall > 0); const r = box.getBoundingClientRect(), W = document.documentElement.clientWidth, d = r.left < 12 ? 12 - r.left : r.right > W - 12 ? W - 12 - r.right : 0; box.style.setProperty('--nudge', `${d}px`); });
  return <div ref={box} class="beyond" role="status"><div class="card2"><b>{nameOf(p.edge.trait)} stops at {Math.round(p.edge.at)}</b><span class="soft">{p.edge.why}</span><Show when={p.edge.pinned}>{x => <button class="link" onClick={() => S.pinTo(x())}>Unpin {nameOf(x()).toLowerCase()}</button>}</Show></div></div>;
}
