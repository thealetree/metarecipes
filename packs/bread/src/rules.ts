import { copy, type Fix, type Limit, type Problem, type State } from '../../../packages/engine/src/index.ts';
import { a, boilThrough, flourMix, form, has, hydration, isBatter, perishable, roomParts, rubbed, formRange } from './dough.ts';
import { source, surface } from './heat.ts';

const b = (id: string) => `bread:${id}`;

/** Ranges that depend on the rest of the recipe. All are hard: they are safety or physics. */
export function limits(s: State): Limit[] {
  const out: Limit[] = [], shape = formRange(s), src = source(s.pick['source']), top = surface(s.pick['surface']);
  const put = (id: string, min: number | undefined, max: number | undefined, why: string) =>
    out.push({ id: b(id), hard: true, why, ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }) });
  put('thick', shape.min, shape.max, `That is as ${a(s, 'thick') > shape.max ? 'thick' : 'thin'} as this shape can be made.`);
  if (has(s, 'fry')) put('thick', undefined, 30, 'Any thicker and it burns in the oil before the middle cooks.');
  if (has(s, 'griddle')) put('thick', undefined, 25, 'Any thicker and the outside burns before the middle cooks.');
  if (has(s, 'bake')) put('bake', Math.max(300, src.min), Math.max(300, Math.min(src.max, top.maxF)), src.max <= top.maxF ? `${src.name} range.` : `${top.name}: not safe any hotter.`);
  if (has(s, 'griddle')) put('griddle', Math.max(300, src.min), Math.min(src.max, src.plate ? 999 : top.maxF), `${src.name} range.`);
  const dry = has(s, 'bake') || has(s, 'griddle') || has(s, 'fry');
  if (has(s, 'boil')) dry ? put('boil', undefined, 4, 'Longer boiling makes the skin crease and shrink.')
    : put('boil', Math.min(20, boilThrough(s)), Math.min(20, boilThrough(s) * 1.6), 'It has to cook right through, without going to mush.');
  if (has(s, 'steam') && !dry) put('steam', Math.min(40, 3 + .42 * a(s, 'thick')), undefined, 'It has to cook right through.');
  if (rubbed(s) && has(s, 'butter')) put('butter', undefined, 85, 'More butter than this will not hold together.');
  // FDA: two hours at most between 40 and 140 °F, one hour above 90 °F.
  if (perishable(s)) {
    const cap = a(s, 'room') > 90 ? 60 : 120, now = roomParts(s), least = { fold: 15, rest: 5, rise: 20, proof: 10 };
    const used = (Object.keys(now) as (keyof typeof now)[]).filter(k => now[k] > 0);
    let over = used.reduce((t, k) => t + now[k], 0) - cap;
    // Shorten what the cook has not locked first, then the locked waits, because safety comes before locks.
    for (const group of [used.filter(k => !s.locks.includes(b(k))), used.filter(k => s.locks.includes(b(k)))]) {
      const slack = group.reduce((t, k) => t + Math.max(0, now[k] - least[k]), 0);
      if (over <= 1e-6 || slack <= 0) continue;
      const k = Math.max(0, 1 - over / slack);
      for (const id of group) put(id, undefined, (least[id] + Math.max(0, now[id] - least[id]) * k) / (id === 'fold' ? 15 : 1), `Dough with egg or milk stays out of the fridge ${cap === 60 ? 'an hour' : 'two hours'} at most.`);
      over -= Math.min(over, slack);
    }
  }
  return out;
}

/** Scale the liquids so the dough lands at this wetness, where 1 is a normal dough. */
function wetTo(s: State, wet: number): Record<string, number> {
  const have = hydration(s) / flourMix(s).drinks, set: Record<string, number> = {};
  for (const id of ['water', 'milk', 'egg']) if (has(s, id)) set[b(id)] = a(s, id) * wet / have;
  return set;
}
const say = (text: string, fixText: string, fix: Fix): Problem => ({ text, fixText, fix });

/** The first thing that stops this being a real recipe, in one plain sentence, with the smallest fix. */
export function problem(s: State): Problem | null {
  const wet = hydration(s) / flourMix(s).drinks, batter = isBatter(s), shape = form(s), th = a(s, 'thick');
  const fatty = rubbed(s), src = source(s.pick['source']), top = surface(s.pick['surface']);
  const loose = ['water', 'milk', 'egg'].some(id => has(s, id));
  if (!loose) return say('There is nothing wet enough to turn this into dough.', 'Add water', { on: [b('water')], set: { [b('water')]: fatty ? 12 : 58 } });
  if (wet < (fatty ? .22 : .55)) return say('This is too dry to hold together.', 'Add more liquid', has(s, 'water') || !loose || wet < .1 ? { on: [b('water')], set: { [b('water')]: Math.max(a(s, 'water'), 2) + ((fatty ? .3 : .65) - wet) * flourMix(s).drinks } } : { set: wetTo(s, fatty ? .3 : .65) });
  if (fatty && has(s, 'autolyse')) return say('Wetting the flour first leaves nothing dry to rub the butter into.', 'Skip that rest', { off: [b('autolyse')] });
  if (has(s, 'rub') && a(s, 'butter') < 5) return say('There is not enough butter to rub in.', 'Mix it in one go instead', { off: [b('rub')] });
  if (has(s, 'rub') && (batter || has(s, 'laminate') || has(s, 'whip'))) return say(batter ? 'Butter can’t be rubbed into a batter.' : 'Rubbed-in butter leaves none to layer or fold through.', 'Melt or soften it instead', { off: [b('rub')] });
  if (has(s, 'whip') && a(s, 'egg') < 15) return say('There is not enough egg to whip.', 'Skip the whipping', { off: [b('whip')] });
  if (has(s, 'whip') && !batter) return say('This dough is too stiff to fold whipped egg through.', 'Skip the whipping', { off: [b('whip')] });
  if (has(s, 'bath') && !has(s, 'boil')) return say('The soda goes in the boiling water, and nothing here is boiled.', 'Leave the soda bath out', { off: [b('bath')] });
  const work = ['knead', 'fold', 'laminate'].filter(id => has(s, id)).map(b);
  if (batter && work.length) return say('This is a batter, too runny to knead, fold or layer.', 'Skip that step', { off: work });
  if (batter && shape !== 'disc' && shape !== 'slab' && shape !== 'loaf') return say(`This is a batter, too runny to shape.`, 'Pour it as rounds instead', { pick: { form: 'disc' } });
  const tooWet = { strands: 1.12, sheet: 1.2, case: 1.05, ring: 1.3, round: 1.6, slab: 99, loaf: 99, long: 1.65, disc: 99 }[shape];
  if (wet > tooWet) return say('This dough is too wet to hold that shape.', 'Use less liquid', { set: wetTo(s, tooWet * .97) });

  const alive = has(s, 'yeast') || has(s, 'starter'), waits = ['rise', 'proof'].filter(id => has(s, id)).map(b);
  if (!alive && waits.length) return say('Nothing in this dough will rise.', 'Skip the rising time', { off: waits });
  if (alive && !waits.length && !has(s, 'cold')) return say('Yeast needs time to work.', 'Add a first rise', { on: [b('rise')] });
  if (has(s, 'laminate') && a(s, 'butter') < 12) return say('Layers need enough butter to keep them apart.', 'Use more butter', { on: [b('butter')], set: { [b('butter')]: 25 } });

  const dry = ['bake', 'griddle', 'fry'].filter(id => has(s, id));
  if (dry.length > 1) return say('It can only finish cooking one way.', `Keep the ${{ bake: 'baking', griddle: 'griddle', fry: 'frying' }[dry[0]!]}`, { off: dry.slice(1).map(b) });
  if (has(s, 'boil') && has(s, 'steam')) return say('Boiling and steaming do the same job.', 'Keep the boiling', { off: [b('steam')] });
  const wetCook = has(s, 'boil') || has(s, 'steam');
  if (!dry.length && !wetCook) return say('Raw flour is not safe to eat, so this has to be cooked.', src.enclosed ? 'Bake it' : 'Cook it on the griddle', { on: [b(src.enclosed ? 'bake' : 'griddle')] });
  if (batter && (wetCook || has(s, 'fry'))) return say('A batter would fall apart in the pot.', src.enclosed ? 'Bake it instead' : 'Cook it on the griddle instead', { off: ['boil', 'steam', 'fry'].filter(id => has(s, id)).map(b), on: dry[0] && dry[0] !== 'fry' ? [] : [b(src.enclosed ? 'bake' : 'griddle')] });
  if (shape === 'loaf' && (has(s, 'griddle') || has(s, 'fry'))) return say('A whole loaf would burn outside before the middle cooked.', 'Make flat rounds instead', { pick: { form: 'disc' }, set: { [b('thick')]: 15 } });
  if (wetCook && !dry.length && has(s, 'boil') && boilThrough(s) > 20) return say('This is too thick to boil through.', 'Make it thinner', { set: { [b('thick')]: 3 }, pick: { form: 'sheet' } });

  if (wetCook && (shape === 'slab' || shape === 'case' || shape === 'loaf')) return dry.length
    ? say(`A ${shape === 'case' ? 'pastry case' : 'whole pan of dough'} can't go in a pot.`, 'Skip the pot', { off: ['boil', 'steam'].filter(id => has(s, id)).map(b) })
    : say(`A ${shape === 'case' ? 'pastry case' : 'whole pan of dough'} can't go in a pot.`, 'Roll it into a sheet and cut it up', { pick: { form: 'sheet' }, set: { [b('thick')]: 3 } });

  // The pot.
  if (wetCook || has(s, 'fry')) {
    const fire = source(s.pick['burner']), pot = surface(s.pick['pot']);
    if (s.pick['burner'] === 'none') return say('This needs a pot over heat.', 'Add a burner and a pot', { pick: { burner: 'gas', pot: 'pot' } });
    if (!fire.open || fire.plate) return say(`${fire.name}: there is nowhere to stand a pot.`, 'Use a burner for the pot', { pick: { burner: 'electric' } });
    if (fire.magnetic && !pot.magnetic) return say(`${pot.name}: it won't heat on induction.`, 'Use a pot', { pick: { pot: 'pot' } });
    if (fire.flame && !pot.flame) return say(`${pot.name}: it could crack or warp over a flame.`, 'Use a pot', { pick: { pot: 'pot' } });
    if (!pot.deep && !(pot.steamer && !has(s, 'boil') && !has(s, 'fry'))) return say(`${pot.name}: it can't hold enough liquid.`, 'Use a pot', { pick: { pot: 'pot' } });
    if (has(s, 'fry') && fire.control < .3) return say('Hot oil over an open fire is too easy to set alight.', src.enclosed ? 'Bake it instead' : 'Cook it on the griddle instead', { off: [b('fry')], on: [b(src.enclosed ? 'bake' : 'griddle')] });
  }
  // The main heat.
  const pan = batter || shape === 'case' || shape === 'loaf';
  const best = src.enclosed ? (src.flame ? (pan ? 'castIron' : 'steel') : shape === 'loaf' ? 'loafPan' : pan ? 'metalPan' : 'sheet') : 'castIron';
  const swap = (text: string, to: string = best) => say(text, `Use ${surface(to).name.toLowerCase()}`, { pick: { surface: to } });
  if (has(s, 'griddle')) {
    if (src.enclosed) return say(`${src.name}: it can't work as a griddle.`, 'Bake it instead', { off: [b('griddle')], on: [b('bake')] });
    if (src.plate) return null;
    if (top.steamer) return swap(`${top.name}: it only works over steam.`);
    if (src.flame && !top.flame) return swap(`${top.name}: it could crack or warp over a flame.`);
    if (src.magnetic && !top.magnetic) return swap(`${top.name}: it won't heat on induction.`);
    if (!top.solid && (batter || wet > 1.25)) return swap(`${top.name}: the ${batter ? 'batter' : 'dough'} would fall through.`);
    if (batter && !top.sides && wet > 2.6) return say(`${top.name}: this batter would run off the edge.`, 'Make the batter thicker', { set: wetTo(s, 2.5) });
  }
  if (has(s, 'bake')) {
    if (src.enclosed) {
      if (!top.oven) return swap(`${top.name}: it doesn't belong in an oven.`);
      if (src.tight && top.brittle) return swap(`${top.name}: it sits too close to the heating elements and could shatter.`);
      if (src.flame && top.maxF < 600) return swap(`${top.name}: this oven is too hot for it.`);
      if (th > src.height * .7) return say(`${src.name}: too low for something this tall.`, 'Make it flatter', { set: { [b('thick')]: src.height * .6 } });
    } else {
      const flat = th <= 25;
      if (src.plate && shape !== 'case') return say(`${src.name}: it can't bake, because heat only comes from below.`, 'Make it thinner and flip it', { off: [b('bake')], on: [b('griddle')], ...(flat ? {} : { set: { [b('thick')]: 22 }, pick: { form: 'disc' } }) });
      const below = `${src.name}: heat only comes from below, so the top won't bake.`;
      if (src.embers) { if (!top.covered) return flat && shape !== 'case' ? say(below, 'Flip it halfway instead', { off: [b('bake')], on: [b('griddle')] }) : swap(below, 'dutchOven'); }
      else return shape === 'case' ? say(below, 'Use an oven', { pick: { source: 'home', surface: 'metalPan' } })
        : say(below, flat ? 'Flip it halfway instead' : 'Make it thinner and flip it', { off: [b('bake')], on: [b('griddle')], ...(flat ? {} : { set: { [b('thick')]: 22 }, pick: { form: 'disc' } }) });
    }
    if (top.steamer) return swap(`${top.name}: it only works over steam.`);
    if (shape === 'loaf' && top.wall < 45) return swap(`${top.name}: a loaf like this needs a deeper tin.`);
    if (batter && top.wall && th > top.wall * .85) return say(`${top.name}: too shallow, so the batter would spill as it rises.`, 'Pour it thinner', { set: { [b('thick')]: Math.max(10, top.wall * .6) } });
    if (pan && !top.sides) return swap(`${top.name}: ${batter ? 'the batter would run off' : shape === 'loaf' ? 'a loaf like this needs a tin' : 'a pastry case needs a tin to stand in'}.`);
  }
  return null;
}

/** How fast a dough's yeast and starter work together, as if it were all instant yeast. */
const lively = (s: State) => a(s, 'yeast') + a(s, 'starter') * .014;
/** More yeast or starter means a shorter wait, and less a longer one. Not all the way, so the result still changes too. Judgment, not measured. */
function retime(before: State, n: State): void {
  const was = lively(before), now = lively(n);
  if (was <= 0 || now <= 0 || has(n, 'powder')) return;
  for (const x of ['rise', 'proof']) if (has(n, x) && has(before, x) && !n.locks.includes(b(x))) n.amount[b(x)] = Math.min(x === 'rise' ? 600 : 240, Math.max(x === 'rise' ? 30 : 15, a(n, x) * (was / now) ** .7));
}

/** When a person changes one thing, keep the dough as wet as it felt. */
export function couple(before: State, after: State, changed: string): State {
  const id = changed.replace('bread:', ''), n = copy(after);
  if (id === 'yeast' || id === 'starter') retime(before, n);
  const by = [b('water'), b('milk')].find(x => n.on[x] && !n.locks.includes(x) && x !== changed);
  if (!by || ['water', 'thick'].includes(id)) return n;
  const flour = flourMix(before).drinks / 100, target = hydration(before) / flour;
  const norm = copy(n), names = ['breadFlour', 'plainFlour', 'cakeFlour', 'wholeWheat', 'spelt', 'rye', 'semolina'];
  if (names.includes(id)) {
    // Mirror how shares are rebalanced, so the new flour's thirst is known.
    const mine = n.on[changed] ? n.amount[changed]! : 0, others = names.filter(x => x !== id && has(n, x) && !n.locks.includes(b(x)));
    const held = names.filter(x => x !== id && has(n, x) && n.locks.includes(b(x))).reduce((t, x) => t + a(n, x), 0), sum = others.reduce((t, x) => t + a(n, x), 0);
    if (sum > 0) for (const x of others) norm.amount[b(x)] = Math.max(1, a(n, x) * Math.max(0, 100 - mine - held) / sum);
  }
  const want = target * flourMix(norm).drinks / 100, gap = want - hydration(norm);
  n.amount[by] = Math.max(2, n.amount[by]! + gap / (by === b('milk') ? .88 : 1));
  return n;
}
