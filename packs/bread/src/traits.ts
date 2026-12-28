import type { State } from '../../../packages/engine/src/index.ts';
import { a, dough, form, has, isBatter, rubbed, sat, sig } from './dough.ts';

/** Hands-on minutes. Kept with the traits because effort is read from it. */
export function hands(s: State): number {
  const mixer = has(s, 'mixer') ? .3 : 1, batter = isBatter(s);
  const shaping = { strands: 14, sheet: 9, case: 9, slab: 3, ring: 11, round: 6, loaf: 4, long: 8, disc: 2 }[form(s)];
  return (batter ? 5 : rubbed(s) ? 9 : 5) + a(s, 'knead') * mixer + a(s, 'fold') * 2 + a(s, 'laminate') * 7 + (has(s, 'scald') ? 5 : 0) + a(s, 'whip') * mixer + (batter ? 2 : shaping)
    + (has(s, 'boil') ? 4 : 0) + (has(s, 'steam') ? 2 : 0) + (has(s, 'griddle') || has(s, 'fry') ? 8 : 2);
}

/** Leaves a score alone up to .9, then eases it toward 1 without a corner, so it never passes 100. */
const top = (x: number) => (x < .9 ? x : 1 - .1 * Math.exp(-(x - .9) / .1));

/** Every knob, for every food, from one set of formulas. Scores are estimates; see docs/RESEARCH.md. */
export function traits(s: State): Record<string, number> {
  const d = dough(s), g = d.gluten, c = d.c;
  const bite = sat(2.4 * (g * (1 - .3 * d.air) + .22 * d.eggSet * (d.wetCook ? 1 : .15) + (d.wetCook ? .12 : 0)) * (.35 + .65 * sig((d.damp - .12) * 22)));
  // An open crumb lets steam out, so its crust dries thinner and crisper.
  const crisp = d.dry ? sat(1.5 * (d.brown * .75 + d.loss * .75) * (has(s, 'fry') ? 1.5 : 1) * (1 - .55 * sig((d.damp - .37 - .07 * d.holes) * 16)) * (1 + .03 * a(s, 'topOil')) * (1 + .15 * d.src.air + .15 * d.top.store * d.top.conduct) * (has(s, 'bake') || has(s, 'fry') ? 1 : .5)) : 0;
  // Sugar and fat hold on to water, so a thick crumb stays soft and its crust soon follows. Layers stay crisp.
  const inside = Math.max(0, c.fat - a(s, 'topOil')), deep = sat(d.th / 14), plush = sat((c.sugar * .6 + inside) / 30) * deep * (1 - .75 * d.layers);
  const strain = Math.abs(d.wet - 1) * .35 + a(s, 'laminate') * .14 + (1 - d.src.control) * .5 + (1 - d.src.even) * .25 + .1 * sig((a(s, 'yeast') - 1.5) * 5) + (1 - d.tired) + .15 * sig((d.pieces - .3) * 12) + (has(s, 'fry') ? .3 : 0);
  const exposed = d.dry ? 1 - .8 * (d.top.covered ? 1 : 0) : .1;
  const out = {
    stretchiness: sat(2.1 * g * (.45 + .7 * d.open) * sig((d.damp - .15) * 16)),
    chewiness: bite,
    airiness: d.air,
    holes: top(1.55 * d.holes),
    tenderness: sig(3.6 * (.3 - .85 * bite + .4 * d.short + .22 * d.air + .005 * Math.min(40, c.sugar) + a(s, 'scald') * .008 - .1 * d.mix.bran)),
    moistness: sig((d.damp - .32) * 13 + a(s, 'scald') * .03 + (2.2 * sat(c.sugar / 40) + 1.5 * sat(inside / 30)) * deep),
    flakiness: sat(.62 * d.pieces + 2.4 * d.layers) ,
    silkiness: sat((d.wetCook ? 1.35 : .12 + .35 * d.damp) * (.45 + .55 * d.developed) * (1 - .6 * d.mix.bran) * (1 + .25 * d.eggSet + .02 * a(s, 'scald'))),
    thickness: top(Math.log(1 + d.th * (1 + 1.1 * d.air)) / Math.log(150)),
    crispness: top(crisp * d.crackle * (1 - .6 * plush)),
    browning: d.brown,
    tanginess: sat(.32 * a(s, 'acid') + a(s, 'starter') * .012 * (1 + a(s, 'cold') / 20 + a(s, 'rise') / 300) + a(s, 'cold') * Math.min(1, a(s, 'yeast') + .1) * .006),
    sweetness: sat(c.sugar / 26),
    richness: sat((c.fat + a(s, 'egg') * .22) / 27),
    earthiness: sat(d.mix.bran * 1.6 + a(s, 'malt') * .09 + a(s, 'seeds') * .045 + a(s, 'herbs') * .12 + d.fermented * .05 + a(s, 'cold') * .004 + d.brown * .12),
    smokiness: sat(1.7 * exposed * (d.src.smoke + d.top.smoke * (d.src.flame ? 1 : 0))),
    keeping: sat(.2 + c.fat / 55 + c.sugar / 45 + .35 * d.sour + a(s, 'scald') * .015 + .01 * d.th * d.damp + (d.dry ? .8 * d.loss * sig((.12 - d.damp) * 30) : 0) + (d.wetCook ? -.1 : 0)),
    forgiveness: 1 - sat(.9 * strain + .1),
    effort: sat(hands(s) / 45),
  };
  for (const k in out) out[k as keyof typeof out] *= 100;
  return out;
}
