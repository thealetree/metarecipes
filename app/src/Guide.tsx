import { createEffect, createSignal, For, on, Show, type JSX } from 'solid-js';
import { setStocking } from './Pantry.tsx';
import { setPicking } from './Picker.tsx';
import * as S from './store.ts';
import { Try } from './Try.tsx';
import { setVibing } from './Vibe.tsx';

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

const WAYS: { pic: string; name: string; text: string; act: (enter: () => void) => void }[] = [
  { pic: 'food', name: 'Pick a food', text: 'Start from one you know', act: () => setPicking('open') },
  { pic: 'feel', name: 'Choose a vibe', text: 'Turn knobs, find a food', act: () => setVibing(true) },
  { pic: 'have', name: 'Use my pantry', text: 'Cook with what you have', act: () => setStocking(true) },
  { pic: 'play', name: 'Surprise me', text: 'Land somewhere new', act: enter => { S.surprise(); enter(); scrollTo(0, 0); } },
];
/** Four ways in, all the same size, because none is the right one for everybody. */
export function Ways(p: { enter: () => void; leave: () => void; busy?: boolean | undefined }) {
  return <ul class="ways"><For each={WAYS}>{w => <li><button disabled={p.busy} onClick={() => { p.leave(); w.act(p.enter); }}><svg viewBox="0 0 96 72" aria-hidden="true">{PIC[w.pic]!()}</svg><b>{w.name}</b><span>{w.text}</span></button></li>}</For></ul>;
}

/** Where one color flows into the next on the welcome page. Each crests about a quarter of a wave away from the one above, so no two run parallel or mirror each other. */
const EDGES = ['M0 84C230 6 430 4 720 52S1210 124 1440 34V121H0Z', 'M0 78C70 98 150 108 240 108C450 108 580 12 840 12C1080 12 1260 60 1440 94V121H0Z', 'M0 22C170 40 340 110 580 110C820 110 950 10 1180 10C1280 10 1370 24 1440 46V121H0Z'];
const Edge = (p: { n: number }) => <svg class="edge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d={EDGES[p.n]!} /></svg>;

/** The idea, one knob to try, four ways in, and answers. The same on the welcome page and in the window. */
export function How(p: { enter: () => void; leave: () => void; /** Partway through cooking there is a recipe to protect, so nothing here starts another. */ busy?: boolean; /** The welcome page already offers the four ways at its top. */ front?: boolean }) {
  return <div class="how">
    <section class="idea" aria-label="The idea"><Show when={p.front}><Edge n={0} /></Show><h2>A recipe that follows you</h2><p class="lead">Most recipes are fixed. This one is alive. Say how you want it to turn out, and the ingredients, times and steps change to match.</p></section>
    <section class="trying" aria-label="Try it"><Show when={p.front}><Edge n={1} /></Show><h2>Try a knob</h2><p class="lead">Every recipe here comes with knobs like this one. Turn one and the ingredients, times and steps adjust as you go. Here’s a little example with egg noodles, so play all you like.</p><Try /></section>
    <Show when={!p.front}><section aria-label="Ways to use it"><h2>Four ways to use it</h2><Ways enter={p.enter} leave={p.leave} busy={p.busy} /></section></Show>
    <section class="knowing" aria-label="Good to know"><Show when={p.front}><Edge n={2} /></Show><h2>Good to know</h2><div class="know"><For each={KNOW}>{([q, a]) => <details><summary>{q}</summary><p>{a}</p></details>}</For></div></section>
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
