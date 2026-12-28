import { createEffect, createSignal, For, on, Show, type JSX } from 'solid-js';
import { setStocking } from './Pantry.tsx';
import { setMood, setPicking } from './Picker.tsx';
import * as S from './store.ts';
import { Try } from './Try.tsx';

export const [guiding, setGuiding] = createSignal(false);

const PIC: Record<string, () => JSX.Element> = {
  food: () => <><path class="i1" d="M8 60q0 -36 40 -36t40 36z" /><path d="M30 50q6 -18 30 -17" fill="none" stroke="#ffd84d" stroke-width="6" stroke-linecap="round" /></>,
  feel: () => <><circle class="i3" cx="48" cy="40" r="28" /><path class="i0" d="M20.5 45a28 28 0 0 0 55 0z" /><path class="l4" d="M62 22l6 -7" /></>,
  have: () => <><path class="i0" d="M10 26h22v34H10z" /><path class="i2" d="M38 36h20v24H38z" /><path class="i1" d="M64 18h22v42H64z" /><path class="i4" d="M8 20h26v6H8zM36 30h24v6H36zM62 12h26v6H62zM4 60h88v4H4z" /></>,
  play: () => <><circle class="i0" cx="36" cy="40" r="25" /><circle class="i2" cx="60" cy="40" r="25" /><path class="i1" d="M48 18a25 25 0 0 1 0 44a25 25 0 0 1 0 -44z" /></>,
};
const KNOW: [string, string][] = [
  ['Turning knobs', 'Drag up or right for more, down or left for less. On a phone, drag sideways. The other knobs follow, because they share the same dough. Turn far enough and it becomes another food.'],
  ['Keeping one thing the way you like it', 'Tap the small pin beside a knob to make it the main goal, and the rest works around it. To hold an ingredient still, tap its name and choose Lock.'],
  ['Your oven, your pans', 'Under “Heat and tools”, pick anything from a home oven to a campfire. Times, temperatures and steps change to suit.'],
  ['When something goes wrong', 'While you’re cooking, tap an amount and enter what really went in. You’ll get a fix for the rest, or see how it will turn out.'],
  ['Keeping a recipe', 'Tap Save under the picture. Saved recipes stay on this device, and you can download them all as a file. Undo takes back any change.'],
  ['How much to trust it', 'Starting points come from the middle of many published recipes. The knob scores are estimates, and no one has baked every mix. Trust your eyes over the clock.'],
];

/** The idea, one knob to try, four ways in, and answers. The same on the welcome page and in the window. */
export function How(p: { enter: () => void; leave: () => void; /** Partway through cooking there is a recipe to protect, so nothing here starts another. */ busy?: boolean }) {
  const Way = (q: { pic: string; name: string; text: string; go: string; act: () => void }) => <li><svg viewBox="0 0 96 72" aria-hidden="true">{PIC[q.pic]!()}</svg><h3>{q.name}</h3><p>{q.text}</p><Show when={!p.busy}><button class="outline" onClick={() => { p.leave(); q.act(); }}>{q.go}</button></Show></li>;
  return <div class="how">
    <section aria-label="The idea"><h2>A recipe that follows you</h2><p class="lead">Most recipes are fixed. This one is alive. Say how you want it to turn out, and the ingredients, times and steps change to match.</p></section>
    <section aria-label="Try it"><h2>Try a knob</h2><Try /></section>
    <section aria-label="Ways to use it"><h2>Four ways to use it</h2><ul class="ways">
      <Way pic="food" name="I know what I want to make" text="Start from a food you know, then make it yours." go="Choose a food" act={() => { setMood(null); setPicking('open'); }} />
      <Way pic="feel" name="I know how it should feel" text="Start from chewy, crisp, or ready in under an hour." go="Choose a feeling" act={() => { setMood('Chewy'); setPicking('open'); }} />
      <Way pic="have" name="I want to use what I have" text="Mark what’s in your kitchen, and recipes keep to it." go="Set up my pantry" act={() => setStocking(true)} />
      <Way pic="play" name="I want to experiment" text="Land somewhere new, or blend any two foods from under the picture." go="Take me somewhere" act={() => { S.surprise(); p.enter(); scrollTo(0, 0); }} /></ul></section>
    <section aria-label="Good to know"><h2>Good to know</h2><div class="know"><For each={KNOW}>{([q, a]) => <details><summary>{q}</summary><p>{a}</p></details>}</For></div></section>
  </div>;
}

/** The guide over whatever is open. Closing it changes nothing underneath. */
export function Guide(p: { enter: () => void }) {
  let box!: HTMLDialogElement;
  const close = () => setGuiding(false);
  createEffect(on(guiding, now => { if (now) { if (!box.open) box.showModal(); } else box.close(); }));
  return <dialog ref={box} aria-label="Guide" onClose={close} onClick={e => e.target === box && close()}><Show when={guiding()}>
    <div class="top"><div class="head"><h2>Guide</h2><button class="link" onClick={close}>Close</button></div></div>
    <div class="scroll"><How enter={p.enter} leave={close} busy={!!S.cook()} /></div></Show></dialog>;
}
