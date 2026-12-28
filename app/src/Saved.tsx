import { createEffect, createSignal, For, on, Show } from 'solid-js';
import { bread, nearest } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import * as B from './bakes.ts';
import { Bakes } from './Log.tsx';
import * as K from './saved.ts';
import * as S from './store.ts';

export const [showing, setShowing] = createSignal(false);
const day = (t: number) => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', ...(new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });

/** Every recipe kept on this device. The one being worked on can be added at the top. */
export function Saved(p: { inside: boolean; enter: () => void }) {
  let box!: HTMLDialogElement, file!: HTMLInputElement;
  const [name, setName] = createSignal(''), [naming, setNaming] = createSignal<string | null>(null), [baked, setBaked] = createSignal(false);
  const close = () => setShowing(false);
  // Only on opening and closing: what is said in here must outlast a change to the list.
  createEffect(on(showing, now => { if (now) { K.setWord(''); K.setGone(null); B.setLost(null); setNaming(null); void K.load(); void B.load(); setName(K.suggested()); if (!box.open) box.showModal(); } else box.close(); }));
  const save = async () => { await K.keep(name()); setName(K.suggested()); };
  return <dialog ref={box} aria-label="Saved recipes" onClose={close} onClick={e => e.target === box && close()}><Show when={showing()}>
    <div class="top"><div class="head"><h2>Saved</h2><button class="link" onClick={close}>Close</button></div>
      <div class="tabs" role="group" aria-label="Show"><button aria-pressed={!baked()} onClick={() => setBaked(false)}>Recipes</button><button aria-pressed={baked()} onClick={() => setBaked(true)}>My bakes</button></div>
      <Show when={p.inside && !baked()}><form class="save" onSubmit={e => { e.preventDefault(); void save(); }}><input type="text" aria-label="Name for this recipe" maxlength="80" value={name()} onInput={e => setName(e.currentTarget.value)} onFocus={e => e.currentTarget.select()} />
        <button class="outline" type="submit">{S.origin() ? 'Save as new' : 'Save this recipe'}</button><Show when={S.origin()}>{o => <button class="outline" type="button" onClick={() => void K.update()}>Update “{o().name}”</button>}</Show></form></Show>
      <p class="soft word" role="status">{K.word()}<Show when={K.gone()}>{g => <>Deleted “{g().name}”. <button class="link" onClick={() => void K.putBack()}>Put it back</button></>}</Show></p></div>
    <div class="scroll"><Show when={!baked()} fallback={<Bakes open={b => { close(); S.openMade(b.state); p.enter(); }} />}><Show when={K.recipes().length} fallback={<p class="soft none">Nothing saved yet. Recipes you save stay on this device.</p>}>
      <ul class="grid"><For each={K.recipes()}>{r => { const l = nearest(bread, r.state)[0]!.l; return <li class="mine">
        <button class="card" aria-label={`Open ${r.name}`} onClick={() => { close(); S.openKept(r); p.enter(); }}><Art state={r.state} feel={bread.measure(r.state)} look={r.state.pick['form'] === l.pick['form'] ? l.look : undefined} label="" /><b>{r.name}</b><span class="soft">{day(r.at)}</span></button>
        <Show when={naming() === r.id} fallback={<div class="links"><button class="link" aria-label={`Rename ${r.name}`} onClick={() => setNaming(r.id)}>Rename</button><button class="link" aria-label={`Delete ${r.name}`} onClick={() => void K.remove(r)}>Delete</button></div>}>
          <form class="save" onSubmit={e => { e.preventDefault(); const v = e.currentTarget.querySelector('input')!.value; setNaming(null); void K.rename(r, v); }}><input type="text" aria-label={`New name for ${r.name}`} maxlength="80" value={r.name} ref={el => queueMicrotask(() => { el.focus(); el.select(); })} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); setNaming(null); } }} /><button class="outline" type="submit">OK</button></form></Show></li>; }}</For></ul></Show></Show>
      <div class="links files"><Show when={K.recipes().length || B.bakes().length}><button class="link" data-tip="download" onClick={K.download}>Download all</button></Show><button class="link" data-tip="bringin" onClick={() => file.click()}>Add from a file</button>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="File to add" onChange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void K.bringIn(f); }} /></div></div>
  </Show></dialog>;
}
