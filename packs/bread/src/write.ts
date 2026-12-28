import { FLOURS } from './controls.ts';
import type { Id, State } from '../../../packages/engine/src/index.ts';
import { PANTRY } from '../../../packages/pantry/src/index.ts';
import { a, dough, dryMinutes, form, has, isBatter, lidShare, perishable, rubbed } from './dough.ts';
import { source, surface } from './heat.ts';
import { grams, plan, splitLid } from './plan.ts';
import { loading, panfuls } from './room.ts';
import { measures, type Say } from './say.ts';

export type Step = { id: Id; title: string; text: string; cue: string; minutes: number; wait: boolean; uses: { id: Id; name: string; grams: number }[]; safety: string[];
  /** Minutes of this step that overlap the ones before it. */
  ahead?: number;
  /** Set on the step during which the heat must be started: how many minutes into it. */
  heatIn?: number;
};

export const span = (m: number) => (m < 1 ? `${Math.max(5, Math.round(m * 12) * 5)} seconds` : m < 9.75 ? `${+(Math.round(m * 2) / 2)} minutes`.replace(/^1 minutes/, '1 minute')
  : m < 20 ? `${Math.round(m)} minutes` : m < 100 ? `${Math.round(m / 5) * 5 || 5} minutes` : `${+(Math.round(m / 30) / 2)} hours`);
const list = (x: string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`);
/** Moving air cooks faster, so fan ovens are set 25 °F lower (King Arthur). */
export const dial = (s: State, f: number) => f - (source(s.pick['source']).air >= .7 ? 25 : 0);
/** Hand height about five inches above the heat (Kingsford). */
const handTest = (f: number) => (f >= 450 ? '2 to 4' : f >= 350 ? '5 or 6' : '8 to 10');

const low = (name: string) => name.toLowerCase().replace('dutch', 'Dutch');
/** A flat base with a tall lid over it, so there are no hot walls to lower the dough past. */
const domed = (s: State) => ['breadOven', 'cloche'].includes(s.pick['surface']!);
/** The recipe in words. Timing and order come only from plan(), so the two can't disagree. */
export function write(s: State, say: Say = measures('g', 'F')): Step[] {
  const degrees = (f: number) => say.temp(f);
  const g = grams(s), src = source(s.pick['source']), top = surface(s.pick['surface']), fire = source(s.pick['burner']);
  const batter = isBatter(s), rub = rubbed(s), shape = form(s), d = dough(s), th = a(s, 'thick'), steps = plan(s);
  const what = batter ? 'batter' : 'dough', guess = src.control < .5;
  const warmRise = d.fermented > 0;
  const T = a(s, 'bake') || a(s, 'griddle');
  const scaldG = a(s, 'scald') / 100 * Object.entries(g).filter(([k]) => (FLOURS as readonly string[]).includes(k.replace('bread:', ''))).reduce((t, [, v]) => t + v, 0);
  const cover = lidShare(s), split = splitLid(s), pot = low(top.name);
  const wetName = has(s, 'water') ? 'water' : 'milk';
  return early(steps.map(p => {
    const uses = p.uses.map(id => ({ id, name: PANTRY[id.replace('bread:', '') as keyof typeof PANTRY].name, grams: g[id] ?? 0 }));
    const items = list(uses.map(u => say.weight(u.grams, u.id) + (/egg/.test(say.weight(u.grams, u.id)) ? '' : ` ${u.name.toLowerCase()}`))), time = span(p.minutes), safety: string[] = [];
    let title = '', text = '', cue = '';
    switch (p.id) {
      case 'scald': title = 'Scald some flour'; text = `Take ${say.weight(scaldG, 'bread:plainFlour')} of the flour and ${say.weight(scaldG, 'bread:water')} of the ${wetName}. Bring the ${wetName} to a boil, stir in the flour until thick, and let it cool until just warm.`; cue = 'A stiff, smooth paste.'; break;
      case 'whip': title = 'Whip the eggs'; text = `Whip ${items} ${time}, until pale and tripled in size.`; cue = 'It falls from the whisk in a ribbon that sits on top.'; break;
      case 'autolyse': title = 'Wet the flour'; text = `Stir together ${items}${has(s, 'scald') ? ', with the scalded paste' : ''}. Cover and leave ${time}.`; cue = 'Smoother and stretchier than when you left it.'; break;
      case 'rub': title = 'Rub in the butter'; text = `With cold butter and cool fingers, rub together ${items}.`; cue = 'Loose crumbs, with a few pea-sized pieces left.'; break;
      case 'bind': title = 'Bring it together'; text = uses.length ? `Sprinkle over ${items}. Press together, handling it as little as you can.` : 'Press the crumbs into a ball.'; cue = 'It holds when squeezed, with no dry patches.'; break;
      case 'mix': title = batter ? 'Mix the batter' : 'Mix'; text = `${has(s, 'butter') && !has(s, 'laminate') ? 'Melt the butter and let it cool a little. ' : ''}${has(s, 'whip') ? 'Gently fold in' : 'Stir together'} ${items || 'everything so far'}${has(s, 'scald') && !has(s, 'autolyse') ? ', with the scalded paste' : ''}.`; cue = batter ? 'Just combined. Small lumps are fine.' : 'No dry flour left.'; break;
      case 'knead': title = 'Knead'; text = `Knead ${time}${has(s, 'mixer') ? ' in the mixer' : ' by hand'}.`; cue = d.wet < .85 ? 'Firm and smooth, not sticky.' : 'Smooth and springy.'; break;
      case 'chill': title = 'Chill'; text = `Wrap it and chill ${time}.`; cue = 'Firm but still able to bend.'; break;
      case 'rest': title = 'Rest'; text = `Cover and rest ${time}.`; cue = batter ? 'Slightly thicker.' : 'It rolls without springing back.'; break;
      case 'fold': { const n = Math.max(1, Math.round(a(s, 'fold'))); title = 'Fold'; text = `Rest 15 minutes, then stretch each side of the dough over the middle with a wet hand. Do this ${n === 1 ? 'once' : `${n} times`}.`; cue = 'Tighter and smoother each time.'; break; }
      case 'rise': title = 'First rise'; text = `Cover and leave ${time} at ${say.temp(a(s, 'room'), 'room')}.`; cue = d.fermented > 1 ? 'Puffy and nearly doubled.' : 'A little puffier.'; break;
      case 'cold': title = 'Fridge'; text = `Cover and refrigerate ${Math.round(a(s, 'cold'))} hours.`; cue = warmRise ? 'Slowly puffed, with some bubbles.' : 'Cold all the way through.'; break;
      case 'laminate': { const n = Math.max(1, Math.round(a(s, 'laminate'))); title = 'Layer'; text = `Roll the dough flat${uses.length ? `, cover two thirds with ${items}, cold but bendable,` : ''} and fold in three like a letter. Chill 20 minutes. Do ${n === 1 ? 'one fold' : `${n} folds`} in all.`; cue = 'Clear layers at the cut edge, with no butter breaking through.'; break; }
      case 'shape': title = 'Shape'; text = {
        strands: `Roll out to ${+th.toFixed(1)} mm, dust with flour, and cut into ribbons.`, sheet: `Roll out to ${+th.toFixed(1)} mm and cut to size.`,
        case: `Roll out to ${+th.toFixed(1)} mm, line the tin and prick the base.`, slab: `${uses.length ? `Coat the pan with half of the ${items}, saving the rest for the top. Ease` : 'Oil the pan, then ease'} the ${what} toward the corners.`,
        ring: 'Divide, roll into balls, then poke a hole through each and widen it.', round: 'Fold the edges under to make a tight round.', loaf: 'Roll it up snugly and set it in the tin, seam down.', long: 'Ease it into a long loaf, keeping the air in.', disc: `Divide and flatten to ${Math.round(th)} mm rounds.` }[shape];
        if (!batter && d.fermented > .3) { if (d.holes > .32) text += ' Go gently, to keep the big bubbles in.'; else if (shape === 'loaf' && d.holes < .12) text += ' Press out any big bubbles first, for an even crumb.'; }
        cue = shape === 'slab' ? 'If it springs back, rest it 10 minutes.' : 'Even all over.'; break;
      case 'proof': title = 'Second rise'; text = `Cover and leave ${time} at ${say.temp(a(s, 'room'), 'room')}.`; cue = 'Puffy. A gentle poke springs back slowly.'; break;
      case 'heat': {
        title = 'Heat up';
        const bits: string[] = [];
        if (has(s, 'boil') || has(s, 'steam')) bits.push(`Bring a pot of ${has(s, 'boil') && !dryMinutes(s) ? 'salted ' : ''}water to a boil on the ${fire.name.toLowerCase()}.`);
        if (has(s, 'fry')) bits.push(`Heat ${say.inches(2)} of oil to ${degrees(a(s, 'fry'))}, in a pot no more than half full. Use a thermometer.`);
        if (T) {
          const where = src.plate ? src.name.toLowerCase() : `${low(top.name)} ${src.enclosed ? 'in' : 'over'} the ${src.name.toLowerCase()}`;
          // Scout Life, 12-inch oven: 17 on top and 8 below for 350°F, 19 and 10 for 400°F.
          const more = Math.max(-3, Math.round((T - 350) / 25)), lidded = top.covered && !src.enclosed && has(s, 'bake');
          bits.push(lidded ? `Bring the ${where} to about ${degrees(T)}. For a 12-inch one that takes roughly ${17 + more} charcoal briquettes on the lid and ${8 + more} underneath.` : guess ? `Get the ${where} to about ${degrees(T)}. To check, hold a hand ${say.inches(5)} above the heat: you should last ${handTest(T)} seconds.`
            : src.enclosed ? `Heat the ${src.name.toLowerCase()} to ${degrees(dial(s, T))}${top.warm && (!top.sides || cover) ? `, with the ${pot}${cover ? ' and its lid' : ''} inside` : ''}.` : `Heat the ${where} to ${degrees(T)}.`);
        }
        text = bits.join(' '); cue = has(s, 'boil') ? 'A steady, rolling boil.' : has(s, 'griddle') ? 'A drop of water skitters.' : 'Fully hot before anything goes in.';
        if (top.care && T && !src.plate) safety.push(top.care);
        if ((T && src.outdoors) || ((has(s, 'boil') || has(s, 'steam') || has(s, 'fry')) && fire.outdoors)) safety.push('Outdoors only. Never use this in a home, tent, camper or garage, even with a window open: it gives off carbon monoxide.');
        if (has(s, 'fry')) safety.push('Stay with hot oil. If it smokes, turn it off. If it catches fire, cover it with a lid and never use water.');
        break;
      }
      case 'boil': title = 'Boil'; text = `${has(s, 'bath') ? `Stir ${say.weight(a(s, 'bath') * 10, 'bread:soda')} baking soda into each liter of water, a little at a time because it foams. ` : ''}Boil ${span(a(s, 'boil'))}${dryMinutes(s) ? ', turning once, then drain' : ', then drain'}.`; cue = dryMinutes(s) ? 'A slightly puffed, shiny skin.' : 'Tender, with no raw white line in the middle.'; break;
      case 'steam': title = 'Steam'; text = `Steam ${time}, with space between pieces.`; cue = 'Puffed and springy.'; break;
      case 'top': title = 'Finish the top'; text = `${uses.length ? `Add ${items}` : ''}${uses.length && shape === 'slab' && has(s, 'topOil') ? ', and drizzle over the saved oil' : uses.length ? '' : 'Drizzle over the saved oil and dimple the dough with your fingertips'}.`; cue = 'An even coat.'; break;
      case 'covered': title = 'Bake with the lid on'; text = `${domed(s) ? `Set the dough on the hot base of the ${pot}, cover it with the ${top.name === 'Bread oven' ? 'domed lid' : 'dome'}` : `${top.warm ? `Lower the dough into the hot ${pot}, put` : 'Put'} the lid on`} and bake ${time}. The trapped steam keeps the outside soft, so it can rise fully.`; cue = 'Fully risen, still pale and a little shiny.';
        safety.push(`The ${pot} and its lid are as hot as the oven. Use dry oven gloves, and tip the lid away from you when it comes off.`); break;
      case 'cook': {
        const each = dryMinutes(s) * (split ? 1 - cover : 1), few = guess ? .7 : .9, more = guess ? 1.4 : 1.12;
        const range = each < 6 ? span(each) : `${Math.max(1, Math.round(each * few))} to ${Math.round(each * more)} minutes`;
        title = split ? 'Bake with the lid off' : has(s, 'bake') ? 'Bake' : has(s, 'fry') ? 'Fry' : 'Cook';
        text = split ? `Take the lid off and bake ${range} more, until the crust is dry and crackly.` : has(s, 'bake') ? `${shape === 'case' ? 'Line with paper and baking beans for the first 13 minutes, then lift them out. ' : ''}Bake ${range} in all${src.even < .6 ? ', turning it around halfway' : ''}.`
          : has(s, 'fry') ? `Fry ${range} in all, turning once. Drain on a rack.` : `Cook ${range} in all, flipping halfway${batter ? ', once bubbles break on top' : ''}.`;
        if (cover && !split) text += cover >= .97 ? ' Keep the lid on the whole time.' : ` Each time, keep the lid on for the first ${span(dryMinutes(s) * cover)}, then take it off.`;
        if (has(s, 'bake')) {
          const { holds, turns, pair } = loading(s), n = panfuls(s), over = n > holds * 1.1;
          if (over) text += ` This is more than ${holds > 1 ? 'that holds' : 'one pan holds'}, so use a bigger one or bake it in ${Math.ceil(n / 1.1)} batches.`;
          else if (pair) text += ' Use two pans, and swap their places halfway.';
          else if (turns > 1) text += ` Bake in ${turns} batches, and keep the waiting dough covered.`;
        } else { const n = Math.ceil(panfuls(s) - .1); if (n > 1) text += ` Work in about ${n} batches.`; }
        cue = a(s, 'dark') > 70 ? 'Deep brown.' : a(s, 'dark') > 35 ? 'Golden brown.' : 'Pale gold.';
        if (has(s, 'bake') && th > 14) cue += ` ${has(s, 'egg') || has(s, 'butter') ? say.temp(190, 'least') : say.temp(200, 'least')} in the middle.`;
        if (guess) cue = `Go by look, not time. ${cue}`;
        if (has(s, 'egg') || batter) safety.push(`Cook until no wet dough is left inside, at least ${say.temp(160, 'least')} if it has egg.`);
        break;
      }
      case 'cool': title = 'Cool'; text = 'Cool on a rack before cutting.'; cue = 'Just warm.'; break;
    }
    if (p.id === (rub ? 'rub' : has(s, 'autolyse') ? 'autolyse' : 'mix')) safety.push("Don't taste it raw. Flour can carry harmful bacteria until it's cooked.");
    if ((p.id === 'rise' || p.id === 'rest') && perishable(s) && !rub) safety.push(`With egg or milk in it, keep the total time out of the fridge under ${a(s, 'room') > 90 ? 'an hour' : 'two hours'}.`);
    return { id: p.id, title, text, cue, minutes: p.minutes, wait: p.wait, uses, safety, ...(p.ahead ? { ahead: p.ahead } : {}) };
  }));
}
/** Heat that has to be started during an earlier step is asked for there, with its warnings, not after it's needed. */
function early(steps: Step[]): Step[] {
  const h = steps.findIndex(x => x.ahead), heat = steps[h];
  if (!heat) return steps;
  let left = heat.ahead!, i = h - 1;
  while (i > 0 && steps[i]!.minutes < left) left -= steps[i--]!.minutes;
  const at = steps[i]!, wait = Math.max(0, at.minutes - left);
  at.text += ` ${wait < 2 ? 'Start the heat as you begin this step' : `Start the heat about ${span(left)} before this ends`}. ${heat.text}`;
  at.safety.push(...heat.safety); at.heatIn = wait;
  heat.text = `This should be under way by now. ${heat.text}`;
  return steps;
}
/** Everything in the recipe that commonly causes allergies. */
export const allergens = (s: State) => [...new Set(Object.keys(grams(s)).flatMap(id => (PANTRY[id.replace('bread:', '') as keyof typeof PANTRY] as { allergens?: string[] }).allergens ?? []))];
