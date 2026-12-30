import { createMemo, createSignal, For, onCleanup, Show } from 'solid-js';
import { flourGrams, hands, loading, panfuls } from '../../packs/bread/src/index.ts';
import * as S from './store.ts';
import { setUnits, units } from './units.ts';
import { time, weight } from './words.ts';

const SERVING = 75, LEAST = 50, MOST = 5000;
const Plus = (p: { more: boolean; name: string; act(): void; off: boolean }) => <button class="step" aria-label={`${p.more ? 'More' : 'Fewer'} ${p.name}`} disabled={p.off} onClick={() => p.act()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={p.more ? 'M12 5v14M5 12h14' : 'M5 12h14'} /></svg></button>;

/** How much to make: by servings, by flour, or enough for the pan. Everything else keeps its proportions. */
export function Size() {
  const [open, setOpen] = createSignal(false);
  const flour = () => flourGrams(S.state()), servings = () => Math.max(1, Math.round(flour() / SERVING));
  const by = (d: number) => S.scaleTo(Math.max(1, servings() + d) * SERVING), grams = (d: number) => { const n = flour() < 200 ? 25 : flour() < 1000 ? 50 : 100; S.scaleTo((d > 0 ? Math.floor(flour() / n + 1.001) : Math.ceil(flour() / n - 1.001)) * n); };
  /** Flour that fills the pan at today's thickness. */
  const full = createMemo(() => { const s = S.state(); if (!s.on['bread:bake'] || S.problem()) return null; const f = flour() * loading(s).holds / panfuls(s); return f >= LEAST && f <= MOST && Math.abs(f / flour() - 1) > .06 ? f : null; });
  return <div class="size"><div class="pairs">
      <div class="line"><span data-tip="servings">Servings, about</span><Plus more={false} name="servings" off={flour() <= LEAST} act={() => by(-1)} /><b>{servings()}</b><Plus more name="servings" off={flour() >= MOST} act={() => by(1)} /></div>
      <div class="line"><span data-tip="flourAll">Flour in all</span><Plus more={false} name="flour in all" off={flour() <= LEAST} act={() => grams(-1)} /><b>{weight(flour(), 'bread:plainFlour')}</b><Plus more name="flour in all" off={flour() >= MOST} act={() => grams(1)} /></div></div>
    <div class="links left"><button class="link" onClick={() => S.scaleTo(flour() / 2)}>Halve it</button><button class="link" onClick={() => S.scaleTo(flour() * 2)}>Double it</button><Show when={full()}>{f => <button class="link" data-tip="fill" onClick={() => S.scaleTo(f())}>Fill the pan</button>}</Show>
      <button class="link" data-tip="units" aria-expanded={open()} onClick={() => setOpen(!open())}>Units</button></div>
    <Show when={open()}><div class="chips"><For each={[['g', 'Grams'], ['oz', 'Ounces'], ['cup', 'Cups']] as const}>{([k, n]) => <button class="outline" aria-pressed={units().weight === k} onClick={() => setUnits({ weight: k })}>{n}</button>}</For><For each={['F', 'C'] as const}>{k => <button class="outline" aria-label={k === 'F' ? '°F, Fahrenheit' : '°C, Celsius'} aria-pressed={units().heat === k} onClick={() => setUnits({ heat: k })}>°{k}</button>}</For></div>
      <Show when={units().weight === 'cup'}><p class="soft hint">Cups are rounded, and flour packs differently every time. A scale is more reliable.</p></Show></Show>
  </div>;
}

/* ---------- when to eat ---------- */
const KEY = 'metarecipes-eat';
const [now, setNow] = createSignal(Date.now());
const [eatAt, setAt] = createSignal<number | null>((() => { try { const n = +localStorage.getItem(KEY)!; return n > Date.now() ? n : null; } catch { return null; } })());
const setEat = (t: number | null) => { setAt(t); try { t ? localStorage.setItem(KEY, String(t)) : localStorage.removeItem(KEY); } catch { /* private window */ } };
const midnight = (t: number) => { const d = new Date(t); return +new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
export function clock(t: number) {
  const days = Math.round((midnight(t) - midnight(now())) / 864e5), at = new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return days === 0 ? at : days === 1 ? `tomorrow at ${at}` : days === -1 ? `yesterday at ${at}` : `${new Date(t).toLocaleDateString([], Math.abs(days) < 7 ? { weekday: 'long' } : { month: 'short', day: 'numeric' })} at ${at}`;
}
const from = () => { const e = eatAt(); return e === null ? null : e - 6e4 * S.minutes(); };
/** When to start, once a time to eat is chosen and can still be met. */
export const planned = () => { const f = from(); return f !== null && f >= now() - 6e4 ? f : null; };
const field = (t: number) => new Date(t).toLocaleString('sv').slice(0, 16).replace(' ', 'T');

/** When it will be ready, or when to start to eat on time. */
export function Eat(p: { extra: number }) {
  const tick = setInterval(() => setNow(Date.now()), 20000); onCleanup(() => clearInterval(tick));
  const [tried, setTried] = createSignal(false), room = () => (eatAt()! - now()) / 6e4, late = () => eatAt() !== null && planned() === null;
  const soon = () => { const t = now() + 6e4 * (S.minutes() + 30), half = 18e5; return Math.ceil(t / half) * half; };
  // A few minutes to get going, so the plan isn't late the moment it's made.
  const GO = 10, spare = () => (planned() ?? 0) - now(), soonish = () => planned() !== null && spare() < 30 * 6e4, fit = createMemo(() => (eatAt() === null || soonish() ? null : S.chilled(room() - GO)));
  /** Into the fridge until it's time. If the time to eat can't be met that way, it no longer applies. */
  const night = () => { const f = eatAt() === null ? null : S.chilled(room() - GO); if (!f) setEat(null); S.sleep(f ?? undefined); };
  const nice = () => { const t = clock(planned()!); return /^\d/.test(t) ? `at ${t}` : t; }, ready = () => { const t = clock(now() + 6e4 * S.minutes()); return /^\d/.test(t) ? `at ${t}` : t; }, meal = () => { const t = clock(eatAt()!); return /^\d/.test(t) ? `at ${t}` : t; };
  return <><p class="when">{eatAt() === null ? `Start now, eat ${ready()}` : late() ? `It can’t be ready ${meal()}. Starting now, you’d eat ${ready()}.` : soonish() ? `Start now, eat ${meal()}` : `To eat ${meal()}, start ${nice()}`}</p>
    <p class="soft total">{time(S.minutes())}, about {time(hands(S.state()))} hands-on{p.extra ? `, plus ${time(p.extra)} if you bake it in batches` : ''}</p>
    <div class="eat"><Show when={eatAt() !== null} fallback={<button class="link" data-tip="eatat" onClick={() => { setTried(false); setEat(soon()); }}>Plan for a time</button>}>
      <label>Eat at <input type="datetime-local" value={field(eatAt()!)} onChange={e => { const t = +new Date(e.currentTarget.value); setTried(false); setNow(Date.now()); if (!Number.isFinite(t)) return; setEat(t); const f = S.napping() && fit(); if (f) S.sleep(f); }} /></label>
      <Show when={fit()}>{f => <button class="outline" data-tip="startnow" onClick={() => S.sleep(f())}>Start now</button>}</Show>
      <Show when={late() && !fit() && room() >= S.LEAST && !tried()}><button class="outline" onClick={() => { S.fitTime(room()); setTried(true); }}>Make it quicker</button></Show>
      <Show when={late() && !fit() && (tried() || room() < S.LEAST)}><span class="soft">{room() < S.LEAST ? 'That’s too soon to make anything.' : 'This is as quick as this recipe gets.'}</span></Show>
      <button class="link" onClick={() => setEat(null)}>Clear</button></Show>
      <Show when={S.slept() && !fit()}><button class="link" data-tip="overnight" onClick={night}>Rest it overnight</button></Show></div></>;
}
