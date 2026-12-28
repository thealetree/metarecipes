import { createMemo, createSignal, For, Show, type JSX } from 'solid-js';
import type { Id } from '../../packages/engine/src/index.ts';
import { canPair, crusty, loading, LOADS, SIZES, SOURCES, SURFACES, vesselWidth, wayOf, WAYS, type Crusty, type Way } from '../../packs/bread/src/index.ts';
import { Row } from './Row.tsx';
import { fits, stock, strict } from './pantry.ts';
import * as S from './store.ts';
import { FORM, say } from './words.ts';

const oven = (more: JSX.Element) => <><rect class="i0" x="6" y="6" width="44" height="44" rx="5" /><rect class="i3" x="12" y="20" width="32" height="22" rx="2" />{more}</>;
const flames = (y = 44) => <><path class="i1" d={`M14 ${y}q-6 -10 3 -20q1 6 5 7q-1 -11 7 -18q0 9 6 13q3 4 1 8q4 -1 4 -6q8 8 2 16Z`} /><path class="i2" d={`M22 ${y}q-2 -7 6 -13q6 6 5 13Z`} /></>;
const ring = <><path class="i4" d="M8 40h40v6H8z" /><path class="i1" d="M14 38q-2 -7 3 -12q4 6 3 12zM25 38q-2 -7 3 -12q4 6 3 12zM36 38q-2 -7 3 -12q4 6 3 12z" /></>;
const pan = (cls: string, y: number, h: number, handle = true) => <><path class={cls} d={`M6 ${y}h34l-4 ${h}h-26z`} />{handle && <path class={cls} d={`M38 ${y}h14v5h-15z`} />}</>;
/** A few flat shapes each, enough to tell them apart. */
const ICON: Record<string, () => JSX.Element> = {
  home: () => oven(<><circle class="i2" cx="15" cy="13" r="3" /><circle class="i2" cx="25" cy="13" r="3" /></>),
  convection: () => oven(<><circle class="i2" cx="15" cy="13" r="3" /><path class="l4" d="M28 31m-6 0a6 6 0 1 1 6 6M28 25v12M22 31h12" stroke-width="2.5" /></>),
  toaster: () => <><rect class="i0" x="4" y="16" width="48" height="28" rx="4" /><rect class="i3" x="9" y="21" width="28" height="18" /><path class="l1" d="M12 25h22M12 35h22" /><circle class="i2" cx="44" cy="25" r="3" /><circle class="i2" cx="44" cy="35" r="3" /></>,
  airFryer: () => <><rect class="i0" x="12" y="4" width="32" height="48" rx="12" /><rect class="i3" x="17" y="26" width="22" height="18" rx="3" /><rect class="i2" x="23" y="31" width="10" height="5" rx="2" /></>,
  pizzaOven: () => <><path class="i0" d="M4 48V34a24 24 0 0 1 48 0v14z" /><path class="i4" d="M14 48V38a14 14 0 0 1 28 0v10z" />{<path class="i1" d="M21 48q-3 -8 5 -14q1 5 4 5q4 4 2 9z" />}</>,
  gas: () => ring, electric: () => <><rect class="i4" x="4" y="38" width="48" height="8" rx="2" /><path class="l1" d="M12 32h32M16 25h24" /></>, induction: () => <><rect class="i4" x="4" y="38" width="48" height="8" rx="2" /><path class="l0" d="M16 30q4 -6 8 0t8 0t8 0M20 20q3 -5 6 0t6 0t6 0" /></>,
  griddle: () => <><rect class="i4" x="4" y="26" width="48" height="10" rx="3" /><path class="i0" d="M10 36h6v10h-6zM40 36h6v10h-6z" /><circle class="i1" cx="44" cy="31" r="2.5" /></>,
  grill: () => <><path class="i0" d="M6 22h44a22 16 0 0 1 -44 0z" /><path class="l4" d="M8 18h40M18 38l-6 14M38 38l6 14" /><path class="i1" d="M24 14q-2 -6 4 -11q5 5 4 11z" /></>,
  campfire: () => <>{flames(42)}<path class="l4" d="M10 50l36 -8M10 42l36 8" /></>, coals: () => <><path class="i4" d="M8 46l5 -9h9l5 9zM29 46l5 -9h9l5 9zM18 35l5 -9h10l5 9z" /><path class="i1" d="M13 46l3 -5h4l3 5zM34 46l3 -5h4l3 5zM24 35l2 -4h5l2 4z" /></>,
  campStove: () => <><path class="i0" d="M20 34h16l4 18h-24z" /><path class="l4" d="M12 30h32" /><path class="i1" d="M22 27q-3 -9 6 -17q8 8 5 17z" /></>,
  rock: () => <><path class="i3" d="M4 44q0 -16 14 -18q8 -8 20 0q14 4 14 18z" />{<path class="l1" d="M14 50h28" />}</>, stone: () => <><ellipse class="i3" cx="28" cy="32" rx="24" ry="9" /><ellipse class="i2" cx="28" cy="28" rx="24" ry="9" /></>, steel: () => <><path class="i4" d="M4 36l10 -12h38l-10 12z" /><path class="i3" d="M4 36h38v5H4z" /></>,
  castIron: () => pan('i4', 26, 14), carbonSteel: () => pan('i0', 27, 10), stainless: () => pan('i3', 25, 14), nonstick: () => <>{pan('i4', 27, 11)}<path class="l1" d="M12 31h20" /></>, tawa: () => <><path class="i4" d="M4 30h38q-19 12 -38 0z" /><path class="i0" d="M40 28h12v5h-14z" /></>, wok: () => <><path class="i4" d="M4 24h40q-4 22 -20 22t-20 -22z" /><path class="i0" d="M42 22h11v5h-12z" /></>,
  sheet: () => <><path class="i3" d="M3 40l9 -16h32l9 16z" /><path class="i0" d="M3 40h50v5H3z" /></>, metalPan: () => <><path class="i0" d="M6 22h44l-4 22h-36z" /><path class="i3" d="M4 18h48v6H4z" /></>, dish: () => <><path class="i3" d="M8 22h40l-4 20h-32z" /><path class="i2" d="M11 32h34l-2 10h-30z" /><path class="l0" d="M4 22h48" /></>,
  loafPan: () => <><path class="i2" d="M12 24q0 -14 16 -14t16 14z" /><path class="i0" d="M6 24h44l-5 22h-34z" /></>, lidded: () => <><path class="i0" d="M8 22h40v24h-40z" /><path class="i3" d="M5 14h46v8H5z" /></>, muffinTin: () => <><path class="i2" d="M8 26a7 7 0 0 1 12 0zM22 26a7 7 0 0 1 12 0zM36 26a7 7 0 0 1 12 0z" /><path class="i0" d="M3 26h50v4H3zM8 30h12l-2 12h-8zM22 30h12l-2 12h-8zM36 30h12l-2 12h-8z" /></>, tartTin: () => <><path class="i0" d="M4 28l4 14h40l4 -14l-6 4l-6 -4l-6 4l-6 -4l-6 4l-6 -4l-6 4z" /></>,
  dutchOven: () => <><path class="i1" d="M8 26h40v14q0 8 -8 8h-24q-8 0 -8 -8z" /><path class="i1" d="M8 23q4 -9 20 -9t20 9zM2 28h6v6h-6zM48 28h6v6h-6z" /><circle class="i4" cx="28" cy="12" r="3.5" /></>, breadOven: () => <><path class="i1" d="M8 38q0 -24 20 -24t20 24z" /><path class="i2" d="M2 41h52v3q0 5 -6 5h-40q-6 0 -6 -5z" /><path class="i1" d="M22 14v-5h12v5h-4v-1.500h-4v1.500z" /></>, cloche: () => <><path class="i1" d="M8 42q0 -28 20 -28t20 28z" /><path class="i2" d="M4 42h48v6H4z" /><circle class="i1" cx="28" cy="12" r="4" /></>,
  pot: () => <><path class="i3" d="M10 18h36v28h-36z" /><path class="i0" d="M7 15h42v6H7zM2 24h8v5H2zM46 24h8v5h-8z" /></>, steamer: () => <><path class="i2" d="M8 22h40v11h-40zM8 35h40v11h-40z" /><path class="l4" d="M8 34h40" stroke-width="2.5" /><path class="i1" d="M8 20q4 -8 20 -8t20 8z" /></>,
  grate: () => <path class="l4" d="M4 24h48M4 40h48M14 18v28M24 18v28M34 18v28M44 18v28" stroke-width="3" />, bare: () => <><path class="i1" d="M6 48l5 -9h9l5 9zM31 48l5 -9h9l5 9z" /><path class="i2" d="M10 34q0 -12 18 -12t18 12z" /></>, none: () => <path class="l4" d="M14 14l28 28M42 14L14 42" />,
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [n === 1 ? 'one' : String(n), () => <>{Array.from({ length: n }, (_, i) => <rect class={i ? 'i3' : 'i0'} x={n < 3 ? 14 : 5 + i % 3 * 17} y={n === 1 ? 16 : n === 2 ? 5 + i * 25 : n > 3 ? 8 + Math.floor(i / 3) * 24 : 20} width={n < 3 ? 28 : 13} height={n === 1 ? 24 : 18} rx="3" />)}</>])),
  pair: () => <><rect class="i0" x="3" y="16" width="23" height="24" rx="3" /><rect class="i0" x="30" y="16" width="23" height="24" rx="3" /></>,
  small: () => <circle class="i0" cx="28" cy="28" r="10" />, regular: () => <circle class="i0" cx="28" cy="28" r="16" />, large: () => <circle class="i0" cx="28" cy="28" r="23" />,
  strands: () => <path class="l0" d="M6 16q11 -8 22 0t22 0M6 28q11 -8 22 0t22 0M6 40q11 -8 22 0t22 0" />, sheet_: () => <path class="i0" d="M8 12h40v32h-40z" />, case: () => <path class="i0" d="M4 22l8 22h32l8 -22h-8l-5 14h-22l-5 -14z" />, slab: () => <rect class="i0" x="4" y="24" width="48" height="18" rx="5" />, ring: () => <path fill-rule="evenodd" class="i0" d="M28 8a20 20 0 1 0 .01 0zM28 21a7 7 0 1 1 -.01 0z" />, round: () => <path class="i0" d="M6 44q0 -30 22 -30t22 30z" />, loaf: () => <path class="i0" d="M12 46V26q-6 -16 16 -16t16 16v20z" />, long: () => <rect class="i0" x="2" y="22" width="52" height="15" rx="7.5" />, disc: () => <><ellipse class="i3" cx="28" cy="33" rx="24" ry="9" /><ellipse class="i0" cx="28" cy="27" rx="24" ry="9" /></>,
  hands: () => <path class="l0" d="M12 44q-4 -12 4 -14l10 4M44 44q4 -12 -4 -14l-10 4M20 18q8 -10 16 0" />, mixer: () => <><path class="i0" d="M8 10h34q6 0 6 6t-6 6h-22v20h-12z" /><path class="i3" d="M26 30h22q0 16 -11 16t-11 -16z" /><path class="i0" d="M4 46h30v5H4z" /><path class="l4" d="M37 22v12" /></>,
};
/** Which tiles the pantry has a say in. */
const KIND: Record<string, string> = { source: 'heat', burner: 'heat', surface: 'pan', pot: 'pan' };
const WAY: Record<Way, string> = { boil: 'pot', steam: 'steamer', bake: 'home', griddle: 'castIron', fry: 'wok', boilBake: 'ring' };
const Icon = (p: { id: string }) => <svg viewBox="0 0 56 56" aria-hidden="true">{ICON[p.id]?.()}</svg>;
type Option = [Id, string];
const named = (x: Record<string, { name: string }>, ok: (id: string) => boolean = () => true): Option[] => Object.entries(x).filter(([k]) => ok(k)).map(([k, v]) => [k, v.name]);
const src = SOURCES as Record<string, { open: boolean; plate?: boolean }>, sur = SURFACES as Record<string, { deep: boolean; steamer?: boolean; name: string }>;

/** All at once first, then two pans, then batches. */
const LOAD: Option[] = ['one', 'pair', '2', '3', '4', '5', '6'].map(k => [k, LOADS[k as keyof typeof LOADS].name]);
/** Everything that isn't food: the heat, what it's cooked in or on, and the kitchen itself. */
export function Tools() {
  const [open, setOpen] = createSignal<string | null>(null), pick = (k: string) => S.state().pick[k]!, on = (x: string) => S.state().on[`bread:${x}`] === true;
  const glideBy = (top: number) => scrollBy({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  /** Open the choices under a tile, or close them. The tile stays put under the finger, even when choices above it close, and the page moves up if its own would be out of sight. */
  const flip = (k: string, tile: HTMLElement) => {
    const was = tile.getBoundingClientRect().top; setOpen(open() === k ? null : k);
    const moved = tile.getBoundingClientRect().top - was; if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
    if (open() !== k) return;
    const end = innerHeight - (document.querySelector('.timers')?.clientHeight ?? 0) - 12, by = Math.min(tile.nextElementSibling!.getBoundingClientRect().bottom - end, tile.getBoundingClientRect().top - 12);
    if (by > 0) glideBy(by);
  };
  /** Once something is picked, come back up to the tile that now shows it, if a long list had pushed it out of sight. */
  const chose = (choice: HTMLElement, act: () => void) => { const tile = choice.closest('.shelf')!.previousElementSibling!; act(); setOpen(null); const top = tile.isConnected ? tile.getBoundingClientRect().top - 12 : 0; if (top < 0) glideBy(top); };
  const wet = () => on('boil') || on('steam') || on('fry'), dry = () => on('bake') || on('griddle');
  const inches = () => `${say().inches(Math.round(vesselWidth(S.state()) / 2.54))} of room`;
  // Two pans that no longer fit side by side go in one after the other.
  const load = () => (pick('loads') === 'pair' && !loading(S.state()).pair ? '2' : pick('loads'));
  // An oven chosen for a pot means baking it.
  const flame = (v: Id) => (src[v]?.open === false ? S.cookIt('bake', v) : S.pick('burner', v));
  // Only looked at once a knob is let go, so it never flickers.
  const lid = createMemo<Crusty | null>(old => { if (S.dragging()) return old; const own = stock(), c = crusty(S.state(), ['dutchOven', 'breadOven', 'cloche'].find(x => own?.has(`pan:${x}`))); return c && fits(c.state, S.state()) ? c : null; }, null);
  const Tile = (p: { k: string; name: string; options: Option[]; note?: string; now?: Id; choose?: (v: Id) => void }) => { const cur = () => p.now ?? pick(p.k); return <>
    <button class="tool" data-tip={`tile:${p.k}`} aria-expanded={open() === p.k} aria-label={`${p.name}: ${p.options.find(o => o[0] === cur())?.[1]}`} onClick={e => flip(p.k, e.currentTarget)}><Icon id={p.k === 'form' && pick('form') === 'sheet' ? 'sheet_' : cur()} /><span class="soft">{p.name}</span><b>{p.options.find(o => o[0] === cur())?.[1]}</b><Show when={p.note}><span class="soft">{p.note}</span></Show></button>
    <Show when={open() === p.k}><div class="shelf" role="group" aria-label={p.name}><div><For each={p.options}>{([v, n]) => <button data-tip={`${p.k === 'burner' ? 'source' : p.k === 'pot' ? 'surface' : p.k}:${v}`} aria-pressed={cur() === v} classList={{ lack: strict() && KIND[p.k] !== undefined && v !== 'none' && v !== 'bare' && !stock().has(`${KIND[p.k]}:${v}`) }} onClick={e => chose(e.currentTarget, () => (p.choose ?? (x => S.pick(p.k, x)))(v))}><Icon id={p.k === 'form' && v === 'sheet' ? 'sheet_' : v} />{n}</button>}</For></div></div></Show></>; };
  return <section aria-label="Heat and tools"><div class="head"><h2>Heat and tools</h2></div><div class="tools">
    <button class="tool" data-tip="tile:way" aria-expanded={open() === 'way'} aria-label={`Cooking: ${wayOf(S.state()) ? WAYS[wayOf(S.state())!] : 'none'}`} onClick={e => flip('way', e.currentTarget)}><Icon id={WAY[wayOf(S.state()) ?? 'bake']} /><span class="soft">Cooking</span><b>{wayOf(S.state()) ? WAYS[wayOf(S.state())!] : 'Not cooked yet'}</b></button>
    <Show when={open() === 'way'}><div class="shelf" role="group" aria-label="Cooking"><div><For each={Object.entries(WAYS) as [Way, string][]}>{([w, n]) => <button data-tip={`way:${w}`} aria-pressed={wayOf(S.state()) === w} onClick={e => chose(e.currentTarget, () => { if (wayOf(S.state()) !== w) S.cookIt(w); })}><Icon id={WAY[w]} />{n}</button>}</For></div></div></Show>
    <Show when={dry()}><Tile k="source" name="Heat" options={named(SOURCES)} /><Show when={!src[pick('source')]?.plate}><Tile k="surface" name="Cooked in or on" options={named(SURFACES, k => !sur[k]!.steamer)} /><Tile k="size" name="Size" options={named(SIZES)} note={inches()} /></Show><Show when={on('bake')}><Tile k="loads" name="Batches" now={load()} options={LOAD.filter(([k]) => k !== 'pair' || canPair(S.state()))} /></Show></Show>
    <Show when={wet()}><Tile k="burner" name="Heat under the pot" options={named(SOURCES, k => !src[k]!.plate)} choose={flame} /><Tile k="pot" name="Pot" options={named(SURFACES, k => sur[k]!.deep || !!sur[k]!.steamer && on('steam'))} /></Show>
    <Tile k="form" name="Shape" options={Object.entries(FORM)} />
    <button class="tool" data-tip="tile:mixing" aria-pressed={on('mixer')} onClick={() => S.flip('bread:mixer', !on('mixer'))}><Icon id={on('mixer') ? 'mixer' : 'hands'} /><span class="soft">Mixing</span><b>{on('mixer') ? 'Stand mixer' : 'By hand'}</b></button>
  </div>
  <Show when={lid()}>{c => <div class="advice"><p>{c().text}</p><button class="outline" data-tip="crusty" onClick={() => S.take(c().state)}>{c().name}<span class="soft"> Crispness +{Math.round(c().gain)}</span></button></div>}</Show>
  <ul class="rows two kitchen"><Row id="bread:room" /><Row id="bread:altitude" /></ul></section>;
}
