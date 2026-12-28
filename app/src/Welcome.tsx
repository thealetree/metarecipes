import { createSignal, For, onCleanup, Show, type JSX } from 'solid-js';
import { blend } from '../../packages/engine/src/index.ts';
import { bread, known, LANDMARKS } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import { MOODS, setMood, setPicking } from './Picker.tsx';
import * as S from './store.ts';
import { cap } from './words.ts';

const TOUR = ['sourdough', 'focaccia', 'bagels', 'croissants', 'pancakes', 'eggNoodles', 'challah', 'sponge', 'naan', 'pretzels'];
/** The front door: one dough that keeps becoming something else, and a few easy ways in. */
export function Welcome(p: { enter: () => void; nav: JSX.Element }) {
  const foods = TOUR.map(id => known(bread).find(f => f.l.id === id)!), [at, setAt] = createSignal(0);
  // It leans toward the next food before it changes over, the way the real recipe does.
  const now = () => { const i = Math.floor(at()) % foods.length, a = foods[i]!, b = foods[(i + 1) % foods.length]!, t = at() % 1; const s = t ? blend(bread, a.s, b.s, t * .5) : a.s; return { l: a.l, s: s.pick['form'] === a.s.pick['form'] ? s : a.s }; };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { const t = setInterval(() => { if (!document.hidden) setAt(x => x + .5); }, 1700); onCleanup(() => clearInterval(t)); }
  return <><header><span class="brand">MetaBread</span>{p.nav}</header><main class="welcome">
    <h1>One dough. Every&nbsp;bread.</h1>
    <p class="lead">Start with something you know, then turn it chewier, crisper or sweeter. The whole recipe follows.</p>
    <div class="morph"><Art state={now().s} feel={bread.measure(now().s)} look={now().l.look} label="" /><p aria-hidden="true">{cap(now().l.name)}</p></div>
    <div class="go"><button class="solid" onClick={() => setPicking('open')}>Pick a food</button>
      <div class="links"><button class="link" onClick={() => { S.surprise(); p.enter(); }}>Surprise me</button><Show when={S.begun()}><button class="link" onClick={p.enter}>Back to my {S.name().l.name}</button></Show></div></div>
    <h2>In the mood for something…</h2>
    <div class="chips"><For each={MOODS}>{m => <button class="outline" onClick={() => { setMood(m.name); setPicking('open'); }}>{m.name}</button>}</For></div>
    <p class="soft hint">{LANDMARKS.length} foods to start from, and everything in between.</p>
  </main></>;
}
