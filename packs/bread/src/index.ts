import type { Pack } from '../../../packages/engine/src/index.ts';
import { CONTROLS, FLOURS, FORMS, TRAITS } from './controls.ts';
import { SIZES, SOURCES, SURFACES } from './heat.ts';
import { fromGrams, grams, grow, minutes, plan } from './plan.ts';
import { couple, limits, problem } from './rules.ts';
import { traits } from './traits.ts';

export const bread: Pack = {
  id: 'bread', controls: CONTROLS, traits: TRAITS, shares: [FLOURS.map(f => `bread:${f}`)],
  picks: { form: [...FORMS], source: Object.keys(SOURCES), surface: Object.keys(SURFACES), burner: [...Object.keys(SOURCES), 'none'], pot: Object.keys(SURFACES), size: Object.keys(SIZES) },
  measure: traits, minutes, limits, couple, problem, plan, grams, fromGrams, grow,
};
export * from './landmarks.ts';
export { SIZES, SOURCES, SURFACES } from './heat.ts';
export { FLOURS, INGREDIENTS, FORMS } from './controls.ts';
export { repan, vesselWidth } from './plan.ts';
export { hands } from './traits.ts';
export * from './doors.ts';
export { write, allergens, span } from './write.ts';
