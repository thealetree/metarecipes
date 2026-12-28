import { createSignal } from 'solid-js';
import type { Id, State } from '../../packages/engine/src/index.ts';
import { bread } from '../../packs/bread/src/index.ts';
import * as db from './db.ts';
import { recover } from './recover.ts';

/** One time someone made something: what they really did, and how it came out. */
export type Bake = { id: string; pack: 'bread'; name: string; state: State; at: number; stars: number; notes: string; photo: string | null; felt: Record<Id, -1 | 1> };
export const [bakes, set] = createSignal<Bake[]>([]);
export const [lost, setLost] = createSignal<Bake | null>(null);
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
export function readBake(x: unknown): Bake | null {
  const o = x as Partial<Bake> | null, state = recover(o?.state); if (!state || typeof o!.name !== 'string') return null;
  return { id: typeof o!.id === 'string' && o!.id ? o!.id : crypto.randomUUID(), pack: 'bread', name: o!.name.trim().slice(0, 80) || 'Untitled', state, at: typeof o!.at === 'number' && Number.isFinite(o!.at) ? o!.at : Date.now(),
    stars: [1, 2, 3, 4, 5].includes(o!.stars!) ? o!.stars! : 0, notes: typeof o!.notes === 'string' ? o!.notes.slice(0, 4000) : '', photo: typeof o!.photo === 'string' && o!.photo.length < 3e6 && PHOTO.test(o!.photo) ? o!.photo : null,
    felt: Object.fromEntries(Object.entries(o!.felt ?? {}).filter(([k, v]) => bread.traits.some(t => t.id === k) && (v === 1 || v === -1))) as Record<Id, -1 | 1> };
}
const sorted = (x: Bake[]) => x.sort((a, b) => b.at - a.at);
export const load = async () => { try { set(sorted((await db.all<unknown>('bakes')).map(readBake).filter(x => x !== null))); } catch { /* said when something is saved */ } };
void load();
export async function log(b: Bake) { await db.put('bakes', b); set(x => sorted([b, ...x.filter(y => y.id !== b.id)])); }
export async function forget(b: Bake) { await db.drop('bakes', b.id); set(x => x.filter(y => y.id !== b.id)); setLost(b); }
export async function unforget() { const b = lost(); if (b) { await log(b); setLost(null); } }

/** Smaller, and redrawn, which also leaves out where and when a phone says it was taken. */
export async function shrink(f: File): Promise<string | null> {
  try {
    const img = await createImageBitmap(f), k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const p = c.getContext('2d')!; p.fillStyle = '#fff'; p.fillRect(0, 0, c.width, c.height); p.drawImage(img, 0, 0, c.width, c.height); img.close();
    const out = c.toDataURL('image/jpeg', .8); return PHOTO.test(out) ? out : null;
  } catch { return null; }
}
