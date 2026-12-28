import { createSignal } from 'solid-js';
import type { Id } from '../../packages/engine/src/index.ts';
import { bread } from '../../packs/bread/src/index.ts';
import * as db from './db.ts';

/** Points each knob reads higher or lower for this person, learned from their own bakes. The recipe model itself never changes. */
export type Taste = Record<Id, number>;
export const STEP = 6, MOST = 18;
export const [taste, set] = createSignal<Taste>({});
export const readTaste = (x: unknown): Taste => Object.fromEntries(Object.entries((x && typeof x === 'object' ? x : {}) as Record<string, unknown>).filter((p): p is [string, number] => bread.traits.some(t => t.id === p[0]) && typeof p[1] === 'number' && Number.isFinite(p[1]) && p[1] !== 0).map(([k, v]) => [k, Math.max(-MOST, Math.min(MOST, v))]));
let touched = false;
void db.all<{ id: string; by?: unknown }>('settings').then(x => { const t = x.find(y => y.id === 'taste'); if (t && !touched) set(readTaste(t.by)); }).catch(() => {});
export function setTaste(t: Taste) { touched = true; set(readTaste(t)); void db.put('settings', { id: 'taste', by: taste() } as { id: string }).catch(() => {}); }
export const nudge = (by: Record<Id, -1 | 1>) => { const t = { ...taste() }; for (const [k, d] of Object.entries(by)) t[k] = (t[k] ?? 0) + d * STEP; setTaste(t); };

/** What the model says, as this person would find it. 0 stays 0, 100 stays 100, and the order never changes. */
export const felt = (k: Id, v: number) => v + (taste()[k] ?? 0) * 4 * v * (100 - v) / 1e4;
/** The way back: what to ask the model for, given where the knob is. */
export function asked(k: Id, v: number): number {
  const o = taste()[k] ?? 0; if (!o || v <= 0 || v >= 100) return v;
  const c = o * 4 / 1e4, b = 1 + 100 * c;
  return 2 * v / (b + Math.sqrt(b * b - 4 * c * v));
}
