import { createMemo, createSignal, onCleanup, onMount, Show } from 'solid-js';
import { along, trace, type State, type Track } from '../../packages/engine/src/index.ts';
import { bread, build, doorway, LANDMARKS, nearest, WAYS, wayOf } from '../../packs/bread/src/index.ts';
import { Art } from './Art.tsx';
import { Knob } from './Knob.tsx';
import { settled } from './motion.ts';
import { amount, cap, time, weight } from './words.ts';

const KEY = 'crispness';
/** Worked out once: plain noodles, and what the same dough becomes past their limit. */
type Path = { noodles: State; far: State; track: Track; low: number; high: number; at: number };
let path: Path | null = null;
const noodles = build(bread, LANDMARKS.find(l => l.id === 'eggNoodles')!);
const ready = (): Path => (path ??= (() => {
  const door = doorway(bread, noodles, KEY, 1)!, track = trace(bread, door.state, KEY), zero = bread.measure(noodles)[KEY]!;
  // Turning down far enough is noodles again, so it never wanders off to a third food.
  const crackers = track.down.filter(x => nearest(bread, along(bread, door.state, track, x.value))[0]!.l.id === door.food);
  return { noodles, far: door.state, track, low: crackers.at(-1)!.value, high: track.up.at(-1)!.value, at: (zero + door.value) / 2 };
})());

/** One real knob on a recipe of its own. Nothing done here touches the recipe being worked on. */
export function Try() {
  const [state, setState] = createSignal<State>(noodles), [on, setOn] = createSignal(false), [asked, setAsked] = createSignal<number | null>(null), [used, setUsed] = createSignal(false);
  onMount(() => { const t = setTimeout(ready, 400); onCleanup(() => clearTimeout(t)); });
  const feel = createMemo(() => bread.measure(state())), food = createMemo(() => nearest(bread, state())[0]!.l), crisp = () => state() !== noodles;
  const pull = (v: number) => { const p = ready(); setAsked(v); setState(v < p.at ? p.noodles : along(bread, p.far, p.track, Math.min(p.high, Math.max(p.low, v)))); };
  const say = () => (!used() ? 'Turn it up and watch the dough change.' : crisp() ? 'Baked, not boiled. Turn it back down and they’re noodles again.' : (asked() ?? 0) > 8 ? 'Boiled noodles can’t get crisp. Keep turning.' : 'Back to the same noodles, to the gram.'), calm = settled(say, 120);
  const way = () => { const w = wayOf(state()); return w ? WAYS[w] : ''; };
  const facts = (): [string, string, string][] => { const a = state(), g = bread.grams(a), g0 = bread.grams(noodles); return [
    ['Cooking', way(), WAYS[wayOf(noodles)!].toLowerCase()], ['Egg', weight(g['bread:egg']!, 'bread:egg'), weight(g0['bread:egg']!, 'bread:egg')],
    ['Rolled to', amount('bread:thick', a.amount['bread:thick']!), amount('bread:thick', noodles.amount['bread:thick']!)], ['Start to finish', time(bread.minutes(a)), time(bread.minutes(noodles))]]; };
  return <div class="try"><div class="see"><Art state={state()} feel={feel()} look={food().look} label={food().name} /><p class="what" aria-live="polite">{cap(food().name)}</p></div>
    <div class="do"><Knob name="Crispness" tip={KEY} value={feel()[KEY]!} was={bread.measure(noodles)[KEY]!} on={on()} asked={null} grab={() => { setOn(true); setUsed(true); }} pull={pull} release={() => { setOn(false); }} />
      <p class="soft hintline">{calm()}</p></div>
    <dl>{facts().map((_, i) => <div><dt class="soft">{facts()[i]![0]}</dt><dd>{facts()[i]![1]}<Show when={facts()[i]![1].toLowerCase() !== facts()[i]![2].toLowerCase()}><span class="was">was {facts()[i]![2]}</span></Show></dd></div>)}</dl></div>;
}
