import { createSignal } from 'solid-js';
import { fromLink, toLink } from '../../packs/bread/src/index.ts';
import { recover, recoverKnobs } from './recover.ts';
import * as S from './store.ts';
import { cap } from './words.ts';

export const [shared, setShared] = createSignal<{ said: string; link: string | null } | null>(null);
let hush = 0;
const say = (said: string, link: string | null = null) => { clearTimeout(hush); setShared({ said, link }); if (!link) hush = window.setTimeout(() => setShared(null), 6000); };
export async function share() {
  const url = `${location.origin}${location.pathname}#bread/${toLink(S.state(), S.knobs())}`, title = cap(S.name().l.name);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); say('Link copied. It holds this exact recipe.'); } catch { say('Copy this link:', url); }
}
/** Open the recipe in the address, if there is one, then tidy the address so a reload doesn't undo later changes. */
export function arrive() {
  const m = /^#bread\/(.+)$/.exec(location.hash); if (!m) return;
  history.replaceState(null, '', '#bread');
  const x = fromLink(m[1]!), s = x && recover(x.state);
  if (s) S.openMade(s, 'This recipe came from a link. Undo brings back yours.', recoverKnobs(x!.knobs, s));
  else say('That link is damaged or from a newer version, so it couldn’t be opened.');
}
