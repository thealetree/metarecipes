import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import { TIPS } from './tips.ts';

const REST = 600;
/** One small bubble for the whole page. It waits until the mouse has rested on something, and never shows mid-drag or on touch. */
export function Tip() {
  const [on, setOn] = createSignal<{ el: Element; text: string } | null>(null);
  let wait = 0, at: Element | null = null, box!: HTMLDivElement;
  const hide = () => { clearTimeout(wait); at = null; setOn(null); };
  const over = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const el = e.target instanceof Element ? e.target.closest('[data-tip]') : null;
    if (el === at) return;
    // Moving straight on to a neighbor needs less of a wait.
    const quick = on() !== null; hide(); at = el;
    const text = el && TIPS[el.getAttribute('data-tip')!];
    if (el && text) wait = window.setTimeout(() => { if (el.isConnected) setOn({ el, text }); }, quick ? 150 : REST);
  };
  const ev = ['pointerdown', 'keydown', 'wheel'] as const;
  onMount(() => { addEventListener('pointerover', over); addEventListener('scroll', hide, true); document.documentElement.addEventListener('pointerleave', hide); for (const x of ev) addEventListener(x, hide, { passive: true }); });
  onCleanup(() => { hide(); removeEventListener('pointerover', over); removeEventListener('scroll', hide, true); document.documentElement.removeEventListener('pointerleave', hide); for (const x of ev) removeEventListener(x, hide); });
  createEffect(() => { const t = on(); if (!t) return; const r = t.el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, W = document.documentElement.clientWidth;
    box.style.left = `${Math.min(W - w - 12, Math.max(12, r.left + r.width / 2 - w / 2))}px`; box.style.top = `${r.top - h - 10 > 8 ? r.top - h - 10 : r.bottom + 10}px`; });
  return <Show when={on()}>{t => <div ref={box} class="whatis" role="tooltip">{t().text}</div>}</Show>;
}
