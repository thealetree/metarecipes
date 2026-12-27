import type { Control, Fix, Id, Note, Pack, Settled, State } from './types.ts';

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const copy = (s: State): State => ({ ...s, packs: [...s.packs], on: { ...s.on }, amount: { ...s.amount }, pick: { ...s.pick }, locks: [...s.locks], scale: { ...s.scale } });

export const control = (pack: Pack, id: Id): Control => {
  const c = pack.controls.find(c => c.id === id);
  if (!c) throw new Error(`Unknown control ${id}`);
  return c;
};
export const isOn = (s: State, id: Id) => s.on[id] === true;
/** The amount in use: zero when the control is off. */
export const amt = (s: State, id: Id) => (s.on[id] ? s.amount[id] ?? 0 : 0);

export function blank(pack: Pack, pick: Record<string, Id>): State {
  const s: State = { v: 1, packs: [pack.id], on: {}, amount: {}, pick, locks: [], timeCeiling: 24 * 60, scale: { by: 'flour', value: 360 } };
  for (const c of pack.controls) { s.on[c.id] = !c.toggle; s.amount[c.id] = c.start; }
  return s;
}

/** Bring each share group back to 100, moving only what is on, unlocked and not just edited. */
function shareOut(pack: Pack, s: State, held?: Id) {
  for (const group of pack.shares) {
    const on = group.filter(id => isOn(s, id));
    if (!on.length) continue;
    let free = on.filter(id => !s.locks.includes(id) && id !== held);
    if (!free.length) free = on.filter(id => !s.locks.includes(id));
    for (let pass = 0; pass < 6; pass++) {
      const gap = 100 - on.reduce((t, id) => t + s.amount[id]!, 0);
      if (Math.abs(gap) < 1e-9) break;
      const total = free.reduce((t, id) => t + s.amount[id]!, 0);
      if (!free.length || total <= 0) break;
      for (const id of free) {
        const c = control(pack, id);
        s.amount[id] = clamp(s.amount[id]! * (1 + gap / total), c.min, c.max);
      }
    }
  }
}

/** Apply ranges, share groups and the pack's limits. Hard limits beat locks, and always say why. */
export function settle(pack: Pack, input: State, held?: Id): Settled {
  const s = copy(input);
  const notes = new Map<Id, Note>();
  for (const c of pack.controls) s.amount[c.id] = clamp(s.amount[c.id]!, c.min, c.max);
  shareOut(pack, s, held);
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (const l of pack.limits(s)) {
      if (!isOn(s, l.id) || (!l.hard && s.locks.includes(l.id))) continue;
      const from = s.amount[l.id]!;
      const to = Math.max(l.min ?? -Infinity, Math.min(l.max ?? Infinity, from));
      if (Math.abs(to - from) < 1e-9) continue;
      s.amount[l.id] = to;
      moved = true;
      notes.set(l.id, { id: l.id, from: input.amount[l.id]!, to, why: l.why });
    }
    if (!moved) break;
  }
  return { state: s, notes: [...notes.values()] };
}

/** A person edits one control directly. */
export function change(pack: Pack, base: State, id: Id, value: number): Settled {
  const next = copy(base);
  const c = control(pack, id);
  next.amount[id] = clamp(value, c.min, c.max);
  return settle(pack, pack.couple(base, next, id), id);
}

export function toggle(pack: Pack, base: State, id: Id, on: boolean): Settled {
  if (!control(pack, id).toggle) return settle(pack, base);
  const group = pack.shares.find(g => g.includes(id));
  // The last member of a share group has nothing to hand its share to.
  if (!on && group && group.filter(x => isOn(base, x)).length <= 1) return settle(pack, base);
  const next = copy(base);
  next.on[id] = on;
  return settle(pack, pack.couple(base, next, id), on ? id : undefined);
}

export function applyFix(pack: Pack, base: State, fix: Fix): Settled {
  const s = copy(base);
  for (const id of fix.off ?? []) s.on[id] = false;
  for (const id of fix.on ?? []) s.on[id] = true;
  Object.assign(s.amount, fix.set);
  Object.assign(s.pick, fix.pick);
  s.locks = s.locks.filter(id => isOn(s, id) && !(fix.set && id in fix.set));
  return settle(pack, s);
}
