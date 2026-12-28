import { blank, clamp, type Id, type State } from '../../packages/engine/src/index.ts';
import { bread, loaded, nearest, PICK, withLid } from '../../packs/bread/src/index.ts';

const obj = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null);
const num = (x: unknown, lo: number, hi: number, or: number) => (typeof x === 'number' && Number.isFinite(x) ? clamp(x, lo, hi) : or);

/**
 * A recipe from an older version, or from a file someone was sent. Only what this version knows is taken over, and only in range.
 * Null when it isn't a recipe at all.
 */
export function recover(x: unknown): State | null {
  const o = obj(x), on = obj(o?.['on']), amount = obj(o?.['amount']), pick = obj(o?.['pick']);
  if (!o || !on || !amount || !pick || o['v'] !== 1 || !bread.controls.some(c => on[c.id] === true && c.toggle)) return null;
  let s = blank(bread, { ...PICK });
  for (const c of bread.controls) { if (c.toggle) s.on[c.id] = on[c.id] === true; s.amount[c.id] = num(amount[c.id], c.min, c.max, c.start); }
  for (const [k, ids] of Object.entries(bread.picks)) if (ids.includes(pick[k] as Id)) s.pick[k] = pick[k] as Id;
  s.locks = Array.isArray(o['locks']) ? bread.controls.map(c => c.id).filter(id => (o['locks'] as unknown[]).includes(id)) : [];
  s.timeCeiling = num(o['timeCeiling'], 15, 1e6, s.timeCeiling);
  s.scale = { by: 'flour', value: num(obj(o['scale'])?.['value'], 50, 5000, 360) };
  // Saved before batches, or before the lid, were part of a recipe.
  if (!pick['loads']) s = loaded(s);
  if (on['bread:lid'] === undefined) s = withLid(s);
  return s;
}
/** Six knobs that exist, or the food's own. */
export const recoverKnobs = (x: unknown, s: State): Id[] => (Array.isArray(x) && x.length === 6 && new Set(x).size === 6 && x.every(k => bread.traits.some(t => t.id === k)) ? x as Id[] : nearest(bread, s)[0]!.l.knobs);
