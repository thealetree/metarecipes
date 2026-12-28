import type { Id, State } from '../../packages/engine/src/index.ts';
import { bread, lidMinutes } from '../../packs/bread/src/index.ts';

export const grams = (g: number) => (g < 9.95 ? `${(Math.round(g * 10) / 10).toFixed(g < .95 || g % 1 > .05 && g % 1 < .95 ? 1 : 0)} g` : `${Math.round(g).toLocaleString()} g`);
export const time = (m: number) => { const r = m < 1 ? 0 : Math.round(m); if (m < 1) return `${Math.max(5, Math.round(m * 12) * 5)} sec`; const d = Math.floor(r / 1440), h = Math.floor(r % 1440 / 60), x = r % 60; return [d && `${d} d`, h && `${h} h`, x && `${x} min`].filter(Boolean).join(' ') || '0 min'; };
export const brief = (m: number) => (m < 90 ? `${Math.round(m)}m` : m < 1440 ? `${+(m / 60).toFixed(m < 600 ? 1 : 0)}h` : `${+(m / 1440).toFixed(1)}d`);
/** Reads "90", "90 min", "3h", "2 days". */
export const minutesFrom = (s: string) => { const n = parseFloat(s); return /d/i.test(s) ? n * 1440 : /h/i.test(s) ? n * 60 : n; };
const names = new Map([...bread.controls, ...bread.traits].map(c => [c.id, c.name]));
export const nameOf = (id: Id) => (id === 'time' ? 'Time available' : names.get(id) ?? id);
export const amount = (id: Id, v: number) => { const c = bread.controls.find(c => c.id === id)!; switch (c.unit) {
  case 'min': return time(v); case 'h': return `${Math.round(v)} h`; case '°F': return `${Math.round(v / (id === 'bread:room' ? 1 : 5)) * (id === 'bread:room' ? 1 : 5)}°F`;
  case 'sets': case 'folds': return `${Math.max(1, Math.round(v))} time${Math.round(v) > 1 ? 's' : ''}`; case 'mm': return `${v < 10 ? v.toFixed(1) : Math.round(v)} mm`; case 'ft': return `${(Math.round(v / 100) * 100).toLocaleString()} ft`;
  case '': return ''; default: return `${v < 10 ? +v.toFixed(1) : Math.round(v)}%`; } };
/** The lid is kept as a share of the bake, but people think of it in minutes. */
export const lid = (s: State, v: number) => time(lidMinutes(s, v));
export const list = (x: string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`);
export const FORM: Record<string, string> = { strands: 'Noodles', sheet: 'Flat sheets', case: 'Pastry case', slab: 'Pan of dough', ring: 'Rings', round: 'Round loaf or balls', loaf: 'Loaf in a tin', long: 'Long loaf', disc: 'Flat rounds' };
export const cap = (s: string) => s.replace(/^./, x => x.toUpperCase());
