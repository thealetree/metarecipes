import { createSignal } from 'solid-js';
import type { Id, State } from '../../packages/engine/src/index.ts';
import * as B from './bakes.ts';
import * as db from './db.ts';
import * as P from './pantry.ts';
import { readTaste, setTaste, taste } from './taste.ts';
import { recover, recoverKnobs } from './recover.ts';
import * as S from './store.ts';
import { cap } from './words.ts';

export type Kept = { id: string; pack: 'bread'; name: string; state: State; knobs: Id[]; at: number };
export const [recipes, setRecipes] = createSignal<Kept[]>([]);
/** What just happened, said once in the window. */
export const [word, setWord] = createSignal('');
export const [gone, setGone] = createSignal<Kept | null>(null);

/** Newest first. Anything that can't be read is left alone in the database rather than thrown away. */
export function readKept(x: unknown): Kept | null {
  const o = x as Partial<Kept> | null, state = recover(o?.state);
  if (!state || typeof o!.name !== 'string' || !o!.name.trim()) return null;
  return { id: typeof o!.id === 'string' && o!.id ? o!.id : crypto.randomUUID(), pack: 'bread', name: o!.name.trim().slice(0, 80), state, knobs: recoverKnobs(o!.knobs, state), at: typeof o!.at === 'number' && Number.isFinite(o!.at) ? o!.at : Date.now() };
}
export async function load() { try { setRecipes((await db.all<unknown>('recipes')).map(readKept).filter(x => x !== null).sort((a, b) => b.at - a.at)); } catch { setWord('This browser won’t let recipes be saved. A private window can do that.'); } }
void load();

const store = async (r: Kept) => { await db.put('recipes', r); setRecipes(x => [r, ...x.filter(y => y.id !== r.id)].sort((a, b) => b.at - a.at)); };
const failed = () => setWord('That couldn’t be saved on this device. Downloading it as a file still works.');
const free = (name: string) => { const taken = new Set(recipes().map(r => r.name.toLowerCase())); let n = name, i = 2; while (taken.has(n.toLowerCase())) n = `${name} ${i++}`; return n; };
/** A name to start from: the food, and what is different about this one. */
export const suggested = () => { const { l, about } = S.name(); return free(cap(about === l.about ? l.name : `${l.name}, ${about}`)); };

export async function keep(name: string) {
  const r: Kept = { id: crypto.randomUUID(), pack: 'bread', name: name.trim().slice(0, 80) || suggested(), state: S.state(), knobs: S.knobs(), at: Date.now() };
  try { await store(r); S.setOrigin(r); setGone(null); setWord(`Saved “${r.name}”.`); } catch { failed(); }
}
/** Put today's changes into the recipe this one was opened from. */
export async function update() {
  const o = S.origin(); if (!o) return;
  const r: Kept = { ...o, name: recipes().find(x => x.id === o.id)?.name ?? o.name, state: S.state(), knobs: S.knobs(), at: Date.now() };
  try { await store(r); S.setOrigin(r); setGone(null); setWord(`Updated “${r.name}”.`); } catch { failed(); }
}
export async function rename(r: Kept, name: string) {
  const n = name.trim().slice(0, 80); if (!n || n === r.name) return;
  try { await store({ ...r, name: n }); if (S.origin()?.id === r.id) S.setOrigin({ ...S.origin()!, name: n }); } catch { failed(); }
}
export async function remove(r: Kept) { try { await db.drop('recipes', r.id); setRecipes(x => x.filter(y => y.id !== r.id)); if (S.origin()?.id === r.id) S.setOrigin(null); setWord(''); setGone(r); } catch { setWord('That couldn’t be deleted.'); } }
export async function putBack() { const r = gone(); if (!r) return; try { await store(r); setGone(null); setWord(`“${r.name}” is back.`); } catch { failed(); } }

/* ---------- files ---------- */
export function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'metarecipes', v: 1, recipes: recipes(), bakes: B.bakes(), pantry: { have: [...P.stock()], strict: P.strict() }, taste: taste() }, null, 1)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `metarecipes-${new Date().toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Adds what is in the file. Nothing already saved is replaced. */
export async function bringIn(f: File) {
  setGone(null);
  let found: Kept[] = [], total = 0, made: B.Bake[] = [], learned: unknown = null, shelf: { have: string[]; strict: boolean } | null = null;
  try { const x = JSON.parse(await f.text()) as { app?: unknown; recipes?: unknown; bakes?: unknown; taste?: unknown; pantry?: { have?: unknown; strict?: unknown } }; if (x.app !== 'metarecipes' || !Array.isArray(x.recipes)) throw 0; total = x.recipes.length; found = x.recipes.map(readKept).filter(r => r !== null); made = Array.isArray(x.bakes) ? x.bakes.map(B.readBake).filter(b => b !== null) : []; learned = x.taste; if (Array.isArray(x.pantry?.have)) shelf = { have: x.pantry.have.filter(id => P.EVERYTHING.includes(id as string)) as string[], strict: x.pantry.strict === true }; }
  catch { setWord('That file isn’t a MetaRecipes download.'); return; }
  let added = 0, same = 0, bakes = 0;
  try { for (const r of found) {
    const here = recipes().find(y => y.id === r.id);
    if (here && here.name === r.name && JSON.stringify(here.state) === JSON.stringify(r.state)) { same++; continue; }
    await store(here ? { ...r, id: crypto.randomUUID(), name: free(r.name) } : { ...r, name: free(r.name) }); added++;
  }
  for (const b of made) if (!B.bakes().some(y => y.id === b.id)) { await B.log(b); bakes++; } } catch { failed(); return; }
  // Adjustments and the pantry only come along to a device that has none of its own.
  if (shelf?.strict && !P.strict()) P.haveOnly(shelf.have);
  if (!Object.keys(taste()).length && Object.keys(readTaste(learned)).length) setTaste(readTaste(learned));
  const bad = total - found.length;
  setWord([`Added ${added} ${added === 1 ? 'recipe' : 'recipes'}.`, bakes ? `And ${bakes} ${bakes === 1 ? 'bake' : 'bakes'}.` : '', same ? `${same} ${same === 1 ? 'was' : 'were'} already here.` : '', bad ? `${bad} couldn’t be read.` : ''].filter(Boolean).join(' '));
}
