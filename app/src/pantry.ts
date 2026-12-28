import { createMemo, createSignal } from 'solid-js';
import type { Id, State } from '../../packages/engine/src/index.ts';
import { BASICS, bread, FOODSTUFF, HEATS, lacks, PANS, reach, type Kitchen, type Stock } from '../../packs/bread/src/index.ts';
import * as db from './db.ts';

/** What someone has at home. Kept apart from recipes, and used only when they ask for it. */
export const EVERYTHING: Id[] = [...FOODSTUFF, ...HEATS, ...PANS];
export const [stock, setStock] = createSignal<Stock>(new Set(BASICS));
export const [strict, setStrict] = createSignal(false);
export const [trouble, setTrouble] = createSignal(false);
type Shelf = { id: 'pantry'; have: Id[]; strict: boolean };
let touched = false;
void db.all<Shelf | { id: string }>('settings').then(x => {
  const p = x.find((y): y is Shelf => y.id === 'pantry');
  // Never over something just chosen while the page was still loading.
  if (p && !touched && Array.isArray(p.have)) { setStock(new Set(p.have.filter(id => EVERYTHING.includes(id)))); setStrict(p.strict === true); }
}).catch(() => { /* private window: it works until the page is closed */ });
const save = () => { touched = true; void db.put('settings', { id: 'pantry', have: [...stock()], strict: strict() } as Shelf).then(() => setTrouble(false), () => setTrouble(true)); };
export function have(id: Id, yes: boolean) { const n = new Set(stock()); yes ? n.add(id) : n.delete(id); setStock(n); setStrict(true); save(); }
export function haveOnly(ids: Id[]) { setStock(new Set(ids)); setStrict(true); save(); }
export function use(on: boolean) { setStrict(on); save(); }

export const within = createMemo(() => reach(bread, stock()));
/** The limits doorways and offers keep to, or null when the pantry isn't in use. */
export const kitchen = createMemo<Kitchen | null>(() => (strict() ? { foods: within().can, ok: s => !lacks(s, stock()).length } : null));
/** Whether an offer takes nothing that isn't there, beyond what the recipe already asks for. */
export const fits = (offer: State, now: State) => { if (!strict()) return true; const already = lacks(now, stock()); return lacks(offer, stock()).every(id => already.includes(id)); };
