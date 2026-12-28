import { createEffect, For, onCleanup, onMount, Show } from 'solid-js';
import { bread, foodNamed, nearest } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import * as S from './store.ts';
import { differences, nameOf } from './words.ts';

/** A small card under a knob at its limit, saying what pushing on would change. */
export function Beyond(p: { edge: S.Edge }) {
  let box!: HTMLDivElement;
  const shut = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('.beyond, .dial'))) S.setEdge(null); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') S.setEdge(null); };
  onMount(() => { addEventListener('pointerdown', shut); addEventListener('keydown', esc); });
  onCleanup(() => { removeEventListener('pointerdown', shut); removeEventListener('keydown', esc); });
  // Centered under its knob, or over it when there's no room below, and never off the edge of the screen.
  createEffect(() => { p.edge; box.style.setProperty('--nudge', '0px'); box.classList.remove('over'); const knob = box.parentElement!.getBoundingClientRect(), tall = box.offsetHeight + 20; box.classList.toggle('over', knob.bottom + tall > innerHeight && knob.top - tall > 0); const r = box.getBoundingClientRect(), W = document.documentElement.clientWidth, d = r.left < 12 ? 12 - r.left : r.right > W - 12 ? W - 12 - r.right : 0; box.style.setProperty('--nudge', `${d}px`); });
  const door = () => p.edge.door, food = () => (door()?.food ? foodNamed(bread, door()!.food!) : null), extra = () => door()?.extra;
  const same = () => { const l = nearest(bread, door()!.state)[0]!.l; return door()!.state.pick['form'] === l.pick['form'] ? l.look : undefined; };
  const title = () => (food() ? `Keep turning for ${food()!.name}` : extra() ? `Keep turning to ${extra()!.on ? 'add' : 'leave out'} ${nameOf(extra()!.id).toLowerCase()}` : `${nameOf(p.edge.trait)} stops at ${Math.round(p.edge.at)}`);
  const lines = () => (door() ? differences(S.state(), door()!.state).filter(x => food() || !/^(In|Out):/.test(x)) : []);
  return <div ref={box} class="beyond" role="status"><Show when={door()} fallback={<div class="card2"><b>{title()}</b><span class="soft">{p.edge.why}</span><Show when={p.edge.pinned}>{x => <button class="link" onClick={() => S.pinTo(x())}>Unpin {nameOf(x()).toLowerCase()}</button>}</Show></div>}>
    <button class="card2" onClick={S.goThrough}><Show when={food()}><Art state={door()!.state} feel={bread.measure(door()!.state)} look={same()} label="" /></Show><b>{title()}</b><For each={lines()}>{x => <span class="soft">{x}</span>}</For></button></Show></div>;
}
