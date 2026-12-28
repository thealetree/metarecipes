# What the engine knows about flour, and how it knows

Collected Dec 27 2026. Each finding says how far it was checked:

- **Read**: the figure was seen on the source page itself.
- **Summary**: seen only in a search summary of the source. Check the page before quoting it.
- **Reasoned**: follows from findings here, but no source gives the number.

Trait scores are estimates. These sources support the direction of each rule, rarely its exact size. Only baking can confirm the scores.

## The five starting formulas

Percent of flour weight. An egg counts as 50 g without shell, baking powder as 4 g a teaspoon, table salt as 6 g a teaspoon ([weight chart](https://www.kingarthurbaking.com/learn/ingredient-weight-chart), read).

| Food | Source amounts | Percent of flour | Cooking | Checked |
|---|---|---|---|---|
| Focaccia | [King Arthur](https://www.kingarthurbaking.com/recipes/big-and-bubbly-focaccia-recipe): 360 g all-purpose, 284 g water, 9 g salt, 5 g sugar, 3 g instant yeast, 18 g oil in the dough, 26 g outside | water 78.9, salt 2.5, sugar 1.4, yeast 0.83, oil 5 + 7.2 | 475°F, 15 to 18 min | Read |
| Bagels | [King Arthur](https://www.kingarthurbaking.com/recipes/bagels-recipe): 480 g bread flour, 303 g water, 12 g salt, 9 g malt powder, 9 g instant yeast | water 63.1, salt 2.5, malt 1.9, yeast 1.9 | boil 3 min, bake 425°F, 20 to 25 min | Read |
| Pancakes | [King Arthur](https://www.kingarthurbaking.com/recipes/simply-perfect-pancakes-recipe): 180 g all-purpose, 283 g milk, 2 eggs, 43 g butter, 2 tsp baking powder, 3/4 tsp salt, 25 g sugar | milk 157, egg 55.6, butter 23.9, powder 4.4, salt 2.5, sugar 13.9 | 375°F griddle, about 4 min | Read |
| Egg noodles | [King Arthur](https://www.kingarthurbaking.com/recipes/fresh-pasta-recipe): 280 g all-purpose, 3 eggs, 1/2 tsp salt | egg 53.6, salt 1.1 | rest 30 min, boil 3 to 4 min | Read |
| Shortcrust | [BBC Good Food](https://www.bbcgoodfood.com/recipes/basic-shortcrust-pastry): 250 g plain, 125 g butter, 1 to 3 tbsp liquid, pinch of salt. [BBC Food](https://www.bbc.co.uk/food/recipes/shortcrustpastry_1278): 175 g, 85 g, 2 to 3 tbsp | butter 50, water 12 (2 tbsp), salt 0.4 | chill 20 min (read), 200°C about 25 min (summary: [Tesco](https://realfood.tesco.com/recipes/shortcrust-pastry.html)) | Read, bake time summary |

## Flour
- **Protein sets the ceiling on strength.** Cake about 7 to 9 percent, all-purpose 10 to 11, bread 12 to 14. Strong flour takes more water and more mixing. Summary: [BC Open Textbook](https://opentextbc.ca/ingredients/chapter/flour-streams-and-types-of-wheat-flour/).
- **Bran drinks water and weakens the network.** Dilution, torn gluten films and competition for water are all proposed; water binding looks strongest. Summary: [KU Leuven](https://lirias.kuleuven.be/retrieve/589094), [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7996265).
- **Spelt is stretchy but weak,** and takes less water than common wheat. Sources disagree on how long to mix it. Summary: [study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9324691).
- **Rye holds together with gums, not gluten.** It takes much more water and needs acid to keep its starch-cutting enzymes in check. Summary: [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7765839).

## Gluten
- Glutenin gives strength and spring; gliadin gives flow and stretch. Water plus work, or water plus time, builds the network. Summary: [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9738829/).
- Rest relaxes dough. One study found 45 to 60 minutes best, with decline after 90. Summary: [study](https://www.sciencedirect.com/science/article/abs/pii/S0268005X25009130).
- An autolyse makes dough stretchier and shortens mixing. This is bakers' experience, not a controlled trial. Summary: [King Arthur](https://www.kingarthurbaking.com/blog/2017/09/29/autolyse-sourdough).
- Salt tightens gluten and slows yeast. Summary: [review](https://mdpi.com/2076-3417/11/7/3093).
- Alkaline salts make noodles firmer, best at about 0.2 to 1.5 percent. Summary: [KU Leuven](https://lirias.kuleuven.be/209947).

- Big, uneven holes come from plenty of water, lively fermentation, well-developed gluten and gentle handling. Pressing the gas out, or whole-grain flour, gives a tighter crumb. Summary: [King Arthur](https://www.kingarthurbaking.com/blog/2020/11/05/producing-an-open-crumb-in-sourdough-bread), [Homemade Food Junkie](https://www.homemadefoodjunkie.com/?p=95478). That kneading, fat and sugar make it finer is **reasoned**.
- Pan de cristal, the most open bread here, uses as much water as flour. Six recipes, listed in recipes.json.

## Fat, sugar and egg
- Fat coats flour and blocks water, so less gluten forms: tender and short. Left in pieces, it separates layers: flaky. Summary: [patent](https://patents.google.com/patent/US3384494A/en).
- At 21 percent sugar, yeast is stressed: less gas, smaller volume, darker color. Read: [Foods 2022](https://www.mdpi.com/2304-8158/11/10/1388/htm).
- Sugar delays the setting of starch and egg, which keeps cakes tender. Summary: [npj Science of Food](https://doi.org/10.1038/s41538-023-00225-y).
- In fresh pasta, more white against yolk makes it firmer and harder to break. Summary: [study](https://agris.fao.org/search/en/records/65de1d9a0f3e94b9e5caae5c). Yolk's effect is disputed.

## Fermentation
- Baker's yeast species grows between about 3 and 45°C, fastest near 32°C. Summary: [study of 27 strains](https://pmc.ncbi.nlm.nih.gov/articles/PMC3067424). The engine uses this curve for gas as well, which is **reasoned**: growth and gas are not the same thing.
- Sourdough bacteria grow fastest at 32 to 33°C, sourdough yeast at 27°C. Growth of the bacteria stops at 4 percent salt. Read: [Gänzle 1998](https://pmc.ncbi.nlm.nih.gov/articles/PMC106434/). So warm favors sour, and cool favors yeast.
- Bakers aim for dough at 75 to 78°F. Read: [King Arthur](https://www.kingarthurbaking.com/blog/2018/05/29/desired-dough-temperature).
- Long cold fermentation strengthens aroma. Summary: [bagel study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7955643). It also uses up sugar, so very long times may brown less.

## Heat, crust and color
- Browning begins above about 120°C once the surface has dried. Summary: [Purlis and Salvadori](https://repositorioslatinoamericanos.uchile.cl/handle/2250/4341177).
- Crispness fades once crust water activity passes about 0.55 and is gone by 0.70. Summary: [Wageningen](https://research.wur.nl/en/publications/water-content-or-water-activity-what-rules-crispy-behavior-in-bre/).
- Early steam delays the crust, giving more rise and shine; a dry finish crisps it. Summary: [Exploratorium](https://annex.exploratorium.edu/cooking/icooks/4-1-03.html).
- Loaves baked in a pot: ten published recipes keep the lid on for 40 to 83 percent of the bake, usually 20 to 35 minutes, then take it off for 10 to 35. Read: [King Arthur](https://www.kingarthurbaking.com/recipes/no-knead-sourdough-bread-recipe), [The Perfect Loaf](https://www.theperfectloaf.com/beginners-sourdough-bread/), [The Woks of Life](https://thewoksoflife.com/sourdough-bread-recipe/), [Once Upon a Chef](https://www.onceuponachef.com/recipes/sourdough-bread-recipe.html), [Breadtopia](https://breadtopia.com/sourdough-pain-de-campagne/). The app starts at 60 percent.
- More time under the lid gives a thinner crust. Read: [The Perfect Loaf](https://www.theperfectloaf.com/simple-weekday-sourdough-bread/). Leaving it on throughout gives a softer one. Read: [Breadtopia](https://breadtopia.com/sourdough-rye-country-bread/).
- More steam makes a crust glossier, paler and easier to break. Summary: [Altamirano-Fortoul 2012](https://redi.cedia.edu.ec/document/170032). How strongly the lid moves the crispness, browning and rise knobs is **reasoned**, not measured.
- Most loaves are done at 190°F inside; lean and dense whole-grain ones go higher, to 205 to 210. Read: [King Arthur](https://www.kingarthurbaking.com/blog/2017/04/07/using-a-thermometer-with-yeast-bread).
- Boiling gelatinizes a bagel's skin. Of 0, 10, 40 and 120 seconds, tasters preferred 40, and longer boils gave less volume. Read: [study](https://www.jstage.jst.go.jp/article/cookeryscience1995/37/3/37_292/_article). Our source recipe boils for 3 minutes, so the two disagree.
- Cooking time for noodles grows with the square of thickness. Summary: [study](https://www.jstage.jst.go.jp/article/jag/72/2/72_7202201/_html/-char/en).

## Keeping
- Bread stales as its starch recrystallizes, fastest just above freezing. Freeze it; don't refrigerate it. Summary: [study](https://agris.fao.org/search/en/records/65df4ed90f3e94b9e5d73a52).
- Scalding 20 to 40 percent of the flour gives softer bread that stales a little more slowly. Read: [Yamauchi 2014](https://www.jstage.jst.go.jp/article/fstr/20/5/20_1071/_html/-char/en).

## Heat sources
- Convection: set it 25°F lower. Read: [King Arthur](https://www.kingarthurbaking.com/blog/2025/03/19/convection-oven-baking).
- Air fryer: 25°F lower and 20 to 25 percent less time. Read: [King Arthur](https://www.kingarthurbaking.com/blog/2022/01/14/everything-you-ever-wanted-to-know-about-baking-in-an-air-fryer).
- 12-inch camp Dutch oven: 17 coals on top and 8 below for 350°F; 19 and 10 for 400°F. Read: [Scout Life](https://scoutlife.org/outdoors/outdoorarticles/177030/conversion-chart-for-dutch-oven-cooking-times-and-temperatures/).
- Hand test about 5 inches above the grate: 2 to 4 seconds is 450 to 550°F, 5 to 6 is 350 to 450, 8 to 10 is 250 to 350. Summary: [Kingsford](https://www.kingsford.com/?p=10117). Sources differ on hand height.
- Heat a Dutch oven 30 to 60 minutes inside the oven, and a stone about as long. We use 40 and 45. Summary: [The Perfect Loaf](https://www.theperfectloaf.com/how-to-bake-bread-in-a-dutch-oven), [Whirlpool](https://www.whirlpool.com/blog/kitchen/sourdough-baking.html), [King Arthur](https://www.kingarthurbaking.com/guides/sourdough/bake.html).
- Steel conducts and stores more heat than stone. Direction only; the well-known "18 times" figure comes from a seller. Summary: [America's Test Kitchen](https://www.americastestkitchen.com/cooksillustrated/equipment_reviews/1420-baking-steels).
- Water boils at 212°F at sea level, 203 at 5,000 ft and 193 at 10,000 ft. High up, use less leavening. Read: [Colorado State](https://extension.colostate.edu/resource/high-elevation-food-preparation/). Yeast down 25 percent. Read: [King Arthur](https://www.kingarthurbaking.com/learn/resources/high-altitude-baking).

## Safety rules
| Rule | Source | Checked |
|---|---|---|
| Never eat raw flour, dough or batter | [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/handling-flour-safely-what-you-need-know) | Read |
| Cook dishes containing egg to 160°F | [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety) | Read |
| Perishables: at most 2 hours between 40 and 140°F, 1 hour above 90°F | [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/handling-food-safely-while-eating-outdoors) | Read |
| Never burn charcoal in a home, tent, vehicle, camper or garage | [Washington Health](https://doh.wa.gov/emergencies/be-prepared-be-safe/severe-weather-and-natural-disasters/power-outages/carbon-monoxide-safety) | Read |
| Opening a window does not make it safe | [CPSC](https://www.cpsc.gov/Newsroom/News-Releases/1999/CPSC-Warns-Never-Use-Charcoal-Grills-Indoors), which refuses automated reading | Summary |
| No camp stove, grill or other fuel-burning gear in a tent, cabin or camper | [New York Health](https://health.ny.gov/publications/6655.pdf) | Read |
| Turn the burner off if oil smokes; cover a burning pan with a lid | [US Fire Administration](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/cooking/) | Read |
| Fry at 350 to 375°F; above 400°F is a hazard | [FSIS](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/deep-fat-frying) (refuses automated reading). The engine never goes above 375°F | Summary |
| Never heat river, wet or porous rock; it can burst | [US Forest Service](https://www.fs.usda.gov/sites/nfs/files/r05/sequoia/publication/Campfire%20Tips%202025.pdf), [Queensland Fire](https://www.fire.qld.gov.au/sites/default/files/2021-12/CEU-CampfireSafety.pdf). Neither can be opened by automated tools; three government sources agree in search | Summary |
| No glass on a stovetop, grill, broiler or in a toaster oven | Pyrex | Summary |

**Applying the two-hour rule to egg or milk dough is our cautious reading.** The FDA states it for perishable food generally, and many published enriched doughs rise longer than that.

## Where sources disagree
- How long to boil bagels: 40 seconds or 3 minutes.
- Whether mixing pancake batter smooth makes it tough. America's Test Kitchen says gluten matters little; Scientific American says it does.
- Whether yolk weakens or stiffens pasta dough.
- How long to mix spelt.

## Still missing
- A measured curve for gas in dough against temperature.
- Numbers for tenderness or flakiness against fat, beyond patents.
- An official US source on bursting rocks.

## Typical recipes, from many cooks

Each of the 38 foods starts from the middle of many published recipes instead of one source. 357 recipes from 33 sites were kept; every link is in [recipes.json](recipes.json).

- **Method:** each ingredient was converted to grams, then to percent of all flour, counting the flour inside a starter. Recipes that were the wrong food, or far too wet or dry to be it, were left out. Starting amounts sit near the middle of what is left, adjusted by judgment so each one makes a coherent recipe.
- **Spread:** `packs/bread/src/typical.ts` keeps the middle half of what cooks use. Tests check every food against it, with some leeway, when at least six recipes were read.
- **Fewest recipes:** every food now rests on at least six. Egg noodles, hand-pulled noodles, tortillas, soft pretzels, croissants and pan de cristal have about that few, so trust them least. Bannock and sponge cake each mix two traditions (bannock with Australian damper, génoise with chiffon).
- **Not read:** sites that refuse automated reading or ask Claude not to read them. Five earlier recipes from two such sites were taken out. Buttermilk and yogurt are modeled as milk plus acid.
- **Vessels and heat sources:** their heat storage, conduction and steam values are reasoned estimates, not measurements.
