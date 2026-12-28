import type { Id, State } from '../../packages/engine/src/index.ts';
import { bread, SOURCES, wayOf, WAYS } from '../../packs/bread/src/index.ts';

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
export const list = (x: string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`);
export const FORM: Record<string, string> = { strands: 'Noodles', sheet: 'Flat sheets', case: 'Pastry case', slab: 'Pan of dough', ring: 'Rings', round: 'Round loaf or balls', loaf: 'Loaf in a tin', long: 'Long loaf', disc: 'Flat rounds' };
export const cap = (s: string) => s.replace(/^./, x => x.toUpperCase());

const tool = (x: Record<string, { name: string }>, id: string | undefined) => x[id!]?.name.toLowerCase() ?? '';
/** What going from one recipe to another involves, biggest first, in a few short lines. */
export function differences(a: State, b: State): string[] {
  const out: string[] = [], way = wayOf(b), ids = bread.controls.filter(c => c.toggle).map(c => c.id), turned = (on: boolean) => ids.filter(id => b.on[id] === on && a.on[id] !== on);
  const COOK = ['boil', 'steam', 'bake', 'griddle', 'fry', 'bath'].map(x => `bread:${x}`), words = (x: Id[]) => { const n = x.map(id => nameOf(id).toLowerCase()); return n.length > 4 ? `${n.slice(0, 3).join(', ')} and ${n.length - 3} more` : list(n); };
  if (way && way !== wayOf(a)) out.push(`${WAYS[way]}${way === 'bake' || way === 'boilBake' ? ` in a ${tool(SOURCES, b.pick['source'])}` : way === 'griddle' ? ` over a ${tool(SOURCES, b.pick['source'])}` : ''}${wayOf(a) ? `, not ${WAYS[wayOf(a)!].toLowerCase()}` : ''}`);
  else if (b.pick['source'] !== a.pick['source'] && (b.on['bread:bake'] || b.on['bread:griddle'])) out.push(`Cooked with a ${tool(SOURCES, b.pick['source'])}`);
  if (b.pick['form'] !== a.pick['form']) out.push(`Shape: ${FORM[b.pick['form']!]!.toLowerCase()}`);
  const more = turned(true).filter(id => !COOK.includes(id)), less = turned(false).filter(id => !COOK.includes(id));
  if (more.length) out.push(`In: ${words(more)}`); if (less.length) out.push(`Out: ${words(less)}`);
  const x = bread.minutes(a), y = bread.minutes(b); if (Math.abs(y - x) > Math.max(5, x * .08)) out.push(`Takes ${time(5 * Math.round(y / 5))}, not ${time(5 * Math.round(x / 5))}`);
  return out;
}
