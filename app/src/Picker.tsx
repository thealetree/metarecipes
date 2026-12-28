import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { bread, known, wants, type Landmark } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import { names } from './Pantry.tsx';
import * as P from './pantry.ts';
import * as S from './store.ts';
import { cap, time } from './words.ts';

export type Why = 'open' | 'blend';
export const [picking, setPicking] = createSignal<Why | null>(null);
type Food = ReturnType<typeof known>[number];
/** Ways in for someone who knows the feeling they want, not the name. */
export const MOODS: { name: string; fits: (f: Food) => number }[] = [
  { name: 'Chewy', fits: f => f.m['chewiness']! - 68 }, { name: 'Soft', fits: f => f.m['tenderness']! - 56 }, { name: 'Crisp', fits: f => f.m['crispness']! - 57 }, { name: 'Airy', fits: f => f.m['airiness']! - 52 },
  { name: 'Sweet', fits: f => f.m['sweetness']! - 33 }, { name: 'Tangy', fits: f => f.m['tanginess']! - 18 }, { name: 'Under an hour', fits: f => 66 - bread.minutes(f.s) }, { name: 'No oven', fits: f => (f.s.on['bread:bake'] ? -1 : 1) },
];
const MINE = { name: 'I can make now', fits: (f: Food) => (P.within().can.has(f.l.id) ? 1 : -1) };
export const [mood, setMood] = createSignal<string | null>(null);

/** Every food as a picture. Pick one to start from, or one to blend toward. */
export function Picker(p: { choose: (l: Landmark, why: Why) => void }) {
  let box!: HTMLDialogElement;
  createEffect(() => { if (picking()) { if (!box.open) box.showModal(); } else box.close(); });
  const foods = createMemo(() => { const m = [...MOODS, MINE].find(x => x.name === mood()), all = known(bread).filter(f => picking() !== 'blend' || f.l !== S.name().l);
    return m ? [{ group: '', foods: all.filter(f => m.fits(f) > 0).sort((a, b) => m.fits(b) - m.fits(a)) }] : [...new Set(all.map(f => f.l.group))].map(group => ({ group, foods: all.filter(f => f.l.group === group) })); });
  const close = () => { setPicking(null); setMood(null); };
  return <dialog ref={box} aria-label={picking() === 'blend' ? 'Blend with another food' : 'Pick a food'} onClose={close} onClick={e => e.target === box && close()}><Show when={picking()}>
    <div class="top"><div class="head"><h2>{picking() === 'blend' ? `Blend ${S.name().l.name} with…` : 'Pick a food'}</h2><button class="link" onClick={close}>Close</button></div>
      <div class="moods" role="group" aria-label="In the mood for"><For each={P.strict() ? [MINE, ...MOODS] : MOODS}>{m => <button class="outline" aria-pressed={mood() === m.name} onClick={() => setMood(mood() === m.name ? null : m.name)}>{m.name}</button>}</For></div></div>
    <div class="scroll"><For each={foods()}>{g => <><Show when={g.group}><h3>{g.group}</h3></Show><div class="grid" style={g.group ? {} : { 'margin-top': '16px' }}><For each={g.foods}>{f =>
      <button class="card" aria-label={cap(f.l.name)} onClick={() => { const why = picking()!; close(); p.choose(f.l, why); }}><Art state={f.s} feel={f.m} look={f.l.look} label="" /><b>{cap(f.l.name)}</b><span class="soft">{P.strict() && !P.within().can.has(f.l.id) ? `Needs ${names(wants(bread, f.s, P.stock()).slice(0, 2))}` : time(5 * Math.round(bread.minutes(f.s) / 5))}</span></button>}</For></div></>}</For></div>
  </Show></dialog>;
}
