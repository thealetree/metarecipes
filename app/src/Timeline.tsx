import { Index } from 'solid-js';
import type { write } from '../../packs/bread/src/index.ts';
import { glide } from './motion.ts';
import { time } from './words.ts';

type Step = ReturnType<typeof write>[number];
export const stage = (s: Step) => (s.id === 'cool' || s.id === 'chill' || s.id === 'cold' ? 'cool' : ['cook', 'boil', 'steam', 'heat'].includes(s.id) ? 'cooking' : s.wait ? 'rise' : 'work');
/** Widths follow the square root of time, so three minutes still shows next to a day. */
export function Timeline(p: { steps: Step[]; now?: number }) {
  return <div class="timeline" role="img" aria-label={`Timeline: ${p.steps.map(s => `${s.title} ${time(s.minutes)}`).join(', ')}`}>
    <Index each={p.steps}>{(s, i) => { const w = glide(() => Math.sqrt(Math.max(1, s().minutes)), 14); return <div class={stage(s())} classList={{ now: p.now === i }} style={{ 'flex-grow': w() }}>{i + 1}</div>; }}</Index></div>;
}
