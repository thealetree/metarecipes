import { createSignal } from 'solid-js';
import type { Heat, Weight } from '../../packs/bread/src/index.ts';

export type Units = { weight: Weight; heat: Heat };
const KEY = 'metarecipes-units', WEIGHTS: Weight[] = ['g', 'oz', 'cup'], HEATS: Heat[] = ['F', 'C'];
/** Ovens are marked in °F in only a few places. */
const local = (): Heat => (/^en$|-(US|LR|KY|BS|BZ|PW|FM|MH|PR|GU|VI)$/i.test(navigator.language) ? 'F' : 'C');
function kept(): Units { try { const x = JSON.parse(localStorage.getItem(KEY)!) as Units; if (WEIGHTS.includes(x.weight) && HEATS.includes(x.heat)) return x; } catch { /* first visit */ } return { weight: 'g', heat: local() }; }
export const [units, set] = createSignal<Units>(kept());
export function setUnits(u: Partial<Units>) { set({ ...units(), ...u }); try { localStorage.setItem(KEY, JSON.stringify(units())); } catch { /* private window */ } }
