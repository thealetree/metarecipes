import { createSignal, For, Show } from 'solid-js';
import type { Id, State } from '../../packages/engine/src/index.ts';
import { bread, nearest } from '../../packs/bread/src/index.ts';
import * as B from './bakes.ts';
import * as S from './store.ts';
import { nudge, setTaste, taste } from './taste.ts';
import { cap, nameOf } from './words.ts';

const Star = (p: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path classList={{ lit: p.on }} d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z" /></svg>;
export const Stars = (p: { n: number }) => <span class="stars" role="img" aria-label={`${p.n} out of 5`}><For each={[1, 2, 3, 4, 5]}>{i => <Star on={i <= p.n} />}</For></span>;

/** After the last step: how did it go? All of it is optional. */
export function Rate(p: { state: State; done(): void }) {
  const l = nearest(bread, p.state)[0]!.l, [stars, setStars] = createSignal(0), [photo, setPhoto] = createSignal<string | null>(null), [felt, setFelt] = createSignal<Record<Id, -1 | 1>>({}), [word, setWord] = createSignal('');
  let notes!: HTMLTextAreaElement, file!: HTMLInputElement;
  const say = (k: Id, d: -1 | 0 | 1) => { const n = { ...felt() }; d ? n[k] = d : delete n[k]; setFelt(n); };
  const save = async () => {
    const b: B.Bake = { id: crypto.randomUUID(), pack: 'bread', name: S.origin()?.name ?? cap(l.name), state: p.state, at: Date.now(), stars: stars(), notes: notes.value.trim().slice(0, 4000), photo: photo(), felt: felt() };
    try { await B.log(b); } catch { setWord('That couldn’t be saved on this device. A private window can cause that.'); return; }
    nudge(felt()); p.done();
  };
  return <div class="rate"><h1 class="ask">How did it turn out?</h1><p class="soft">Kept on this device only. Fill in as much as you like.</p>
    <div class="starry" role="radiogroup" aria-label="Rating"><For each={[1, 2, 3, 4, 5]}>{i => <label><input type="radio" name="stars" class="hidden" aria-label={`${i} star${i > 1 ? 's' : ''}`} onChange={() => setStars(i)} /><Star on={i <= stars()} /></label>}</For></div>
    <label class="notes"><span>Notes</span><textarea ref={notes} rows="3" maxlength="4000" placeholder="What you’d do again, or change" /></label>
    <Show when={photo()} fallback={<button class="outline" onClick={() => file.click()}>Add a photo</button>}>{x => <div class="shot"><img src={x()} alt="Your bake" /><button class="link" onClick={() => setPhoto(null)}>Remove photo</button></div>}</Show>
    <input ref={file} type="file" accept="image/*" hidden aria-label="Photo" onChange={async e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!f) return; const x = await B.shrink(f); setPhoto(x); setWord(x ? '' : 'That picture couldn’t be read.'); }} />
    <h2>Was it what the knobs said?</h2><p class="soft">Your answers adjust how the knobs read for you.</p>
    <ul class="rows"><For each={l.knobs}>{k => <li class="verdict" role="radiogroup" aria-label={nameOf(k)}><span>{nameOf(k)}</span><div><For each={[[-1, 'Less'], [0, 'As said'], [1, 'More']] as const}>{([d, n]) => <button role="radio" aria-checked={(felt()[k] ?? 0) === d} onClick={() => say(k, d)}>{n}</button>}</For></div></li>}</For></ul>
    <p class="soft" role="status">{word()}</p>
    <button class="solid" onClick={() => void save()}>Save to my bakes</button><div class="next"><button class="link" onClick={p.done}>Skip</button></div></div>;
}

/** What has been learned from their bakes, always in sight of being undone. */
export function Learned() {
  const all = () => Object.entries(taste());
  return <Show when={all().length}><div class="learned"><h3>Adjusted to your bakes</h3><p class="soft">These knobs read differently for you, because of how things turned out.</p>
    <ul class="rows"><For each={all()}>{([k, v]) => <li class="verdict"><span>{nameOf(k)} reads up to {Math.abs(v)} {v > 0 ? 'higher' : 'lower'}</span><button class="link" aria-label={`Undo the ${nameOf(k).toLowerCase()} adjustment`} onClick={() => { const t = { ...taste() }; delete t[k]; setTaste(t); }}>Undo</button></li>}</For></ul>
    <button class="link" onClick={() => setTaste({})}>Reset them all</button></div></Show>;
}

export function Bakes(p: { open(b: B.Bake): void }) {
  const day = (t: number) => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return <><Show when={B.lost()}>{b => <p class="soft">Deleted “{b().name}”. <button class="link" onClick={() => void B.unforget()}>Put it back</button></p>}</Show>
    <Show when={B.bakes().length} fallback={<p class="soft none">Nothing here yet. When you finish the last step in “Start cooking”, you can note how it went.</p>}>
      <ul class="bakes"><For each={B.bakes()}>{b => <li><Show when={b.photo}>{x => <img src={x()} alt={`Photo of ${b.name}`} />}</Show><div><h3>{b.name}</h3><p class="soft">{day(b.at)}</p><Show when={b.stars}><Stars n={b.stars} /></Show><Show when={b.notes}><p class="wrote">{b.notes}</p></Show>
        <Show when={Object.keys(b.felt).length}><p class="soft">{cap(Object.entries(b.felt).map(([k, d]) => `${d > 0 ? 'more' : 'less'} ${nameOf(k).toLowerCase()}`).join(', '))} than the knobs said.</p></Show>
        <div class="links left"><button class="link" aria-label={`Make ${b.name} again`} onClick={() => p.open(b)}>Make it again</button><button class="link" aria-label={`Delete the ${b.name} bake`} onClick={() => void B.forget(b)}>Delete</button></div></div></li>}</For></ul></Show><Learned /></>;
}
