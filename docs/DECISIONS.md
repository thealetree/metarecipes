# Decisions

## 2026-12-27
- **Look before engine.** Van chose to settle the main screen design first. The prompt's order was engine first.
- **No skeuomorphism.** Minimalist, abstracted Scandinavian kitchen: clean, crisp, colorful. Knobs are flat round dials with precise behavior, not drawings of hardware.
- **Three directions in round 1,** each with its own color pair, so color is judged in place.
- **Solid for the UI layer.** It updates only the values that changed, which suits live dragging.
- **Amounts are percent of total flour, including flour in the starter.** The prototypes used two different definitions.
- **Prototypes moved unchanged to `prototype/`,** where the prompt expects them.
- **Cobalt and coral** (direction C's colors) chosen by Van after round 1.
- **Calmer flow requested by Van:** round 1 felt cluttered. The redraw uses one idea per section and one spacing scale, and shows details on tap. Approved by Van.
- **Recipes stay correctable while cooking.** Requested by Van. A wrong amount becomes a fixed fact and the remaining steps rebalance around it. See "Live correction while cooking" in `PLAN.md`.
- **On desktop the recipe sits below the knobs,** not beside them as the prompt asked, as part of the approved calm flow.
- **Heat source is a variable.** Requested by Van: hot rock, campfire, cast iron, ovens of all kinds. Sources and surfaces are data rows with shared physical properties, so the engine has no special case per source.
- **Knobs and foods approved by Van.** Added smokiness, silkiness and thickness; renamed crust to browning and ease to forgiveness. 28 landmarks.
- **The site is MetaRecipes, with MetaBread as its first part.** Van's idea. This replaces the prompt's `/metabread/` address with `/metarecipes/`. Only MetaBread is in scope to build. Single ingredients such as potato or egg would be views across all parts, not parts of their own.
- **Later parts chosen by Van:** beer, wine, cheese, ferments, soups and sauces, chocolate, ice cream. Not in current scope.
- **Hosting follows Van's KLADG and sighlo setup:** GitHub Actions publishes only the built folder. Address: `thealetree.github.io/metarecipes`, no custom domain for now.

## Dec 27 2026: engine results
- **One model holds all five foods.** Every knob is one formula for every food; nothing tests for a food, source or surface by name. The formulas were tuned while looking at these same five foods, so the next 23 are the first fair test.
- **What broke and how it was fixed:** flakiness fell from 43 to 0 where butter switches from rubbed in to mixed (now blends smoothly, with a test); topping oil weakened the gluten inside; oil and seeds could vanish from boiled food; a Dutch oven on an indoor burner was given coals.
- **Special cases that remain:** the written method switches at two points (rubbed or mixed, dough or batter), and a pastry case bakes 13.5 minutes longer because the beans shield it.
- **Cook time is worked out, not a control.** It follows from thickness, temperature and how dark, so no setting can leave the middle raw.
- **Egg or milk dough stays out of the fridge two hours at most,** even over a lock. This is a cautious reading of FDA advice.
- **Left for stage 4, when a food needs them:** preferments, creaming, whipped eggs, extruding, other flours, add-ins, and scaling by pan.
- **Speed:** a knob turn takes about 10 ms on a Mac and suggestions nearly a second. Both should run off the main thread in the app.

## Main screen (Dec 27 2026)
- **Smooth knobs.** Grabbing a knob traces one continuous path from the current recipe in a background worker; dragging slides along it. One animation loop eases everything else. The knob in hand follows closely, connected ones glide.
- **A knob stops instead of breaking a recipe.** It first holds back the one ingredient causing trouble and carries on with the rest. It also stops when each point gained would cost more than four points elsewhere.
- **Time available** is a ceiling: raising it only makes room, lowering it shortens the recipe.
- **Solid 1.9**, because the Vite plugin doesn't support Solid 2 yet.
- **"How it's made"** stays one line until opened, to keep the approved calm page.

## Dec 27, 2026: Van's review of the first main screen
- The site opens on a welcome page, never inside a recipe. The recipe lives at `#bread`.
- The food's name opens a picture grid of every food. The Find menu is gone, and so is the "Contains wheat" line.
- Any food can be blended toward any other. Amounts fade; shapes, tools and techniques change over halfway.
- Order down the page: knobs, what's in it (two columns when there's room), heat and tools, recipe.
- Heat source, cooking vessel, vessel size, pot, shape and mixing are always visible.
- Knobs fill from the bottom and deepen with their value; a maxed knob is solid with a ring.
- Timeline parts lift with a small popup. Clicking keeps it open, and waits can be changed there.

## Dec 27, later: loaf, drags and pinning
- **Rustic loaf.** Van: nobody knows it as country sourdough. Renamed, first in the grid, with its own whole-loaf drawing. Loaves come first.
- **Knobs turn both ways.** Up is the same as right, down the same as left. A finger still turns them sideways only, so a vertical swipe scrolls the page.
- **Pinning.** One knob can be the main goal. The solver holds it within about a point while other knobs turn, and wins it back after an ingredient, oven, pan or blend changes. A change made by hand stays as set. Time limits, safety and "no recipe that can't be made" still beat the pin. A goal out of reach stays visible as a hollow mark. Picking a new food clears it.

## Dec 28: doorways between foods
- **Why.** Van: noodles never became dumplings, a loaf or crackers, and couldn't go in an oven. Knobs only moved amounts, so every food was a walled room.
- **Doorways.** A knob stops at its limit and a small card says what pushing on would change. The next push the same way goes through; one doorway per push. Turning back before letting go, or Undo, returns the exact recipe. This replaces the list of suggestions, and the old rule that a knob never adds, removes or swaps anything: now it can, but only after saying so.
- **Where they lead.** `packs/bread/src/doors.ts` offers the smallest real change that helps: one ingredient in or out, the same dough cooked another way, or part of the way to the closest known food. Locks and a pinned knob count. Weights there are judgment, checked by reading the results for every food.
- **Cooking is a main choice.** Boiled, steamed, baked, griddled, fried, or boiled then baked. Choosing an oven for a pot of noodles bakes them.

## Dec 28, later: knobs follow the hand
- **No stopping.** Van found the stop-and-push doorways clunky and confusing. This replaces them: the knob in hand is always exactly where it's put, and the recipe comes as close as it can. Where there's a gap between two foods, it changes over halfway across, and changes back on the way back. A small label names the food it has become. Let go, and the knob settles on what the recipe really is.
- **Reach, measured** over every food's own knobs, in steps of 5: within 3 points of the hand 85% of the time, within 10 points 95%. Smokiness is the weak one, since it needs a fire.
- **Knobs stay where they are** when a turn makes another food. Swapping them on release made the others jump.
- **Clicks and highlighting.** The whole knob, label included, is the handle. Dragging can't select text. One click no longer opens the number box; a double-click or Enter does.
- **"Stays fresh"** replaces "Keeping quality".
- **Tooltips** appear when the mouse rests on something for 0.6 seconds, never mid-drag or on touch. Words live in `app/src/tips.ts`; a test fails if a control has none.
- **Amounts in plain sight.** Every row has less, more and take-out buttons; the name still opens the slider and lock. The add list stays open.
- **Yeast and starter** work alone or together, and where one is in, the other is offered. Changing either by hand re-times unlocked rises (weaker lift, longer wait) by the ratio to the power .7, so the result changes too. That exponent is judgment.

## Dec 28, evening: pans and batches
- **Batches are a choice, not a side effect.** They were recomputed at every knob movement, so baking time jumped by a whole batch mid-turn. Now `pick.loads` (all at once, two pans at once, or 2 to 6 batches) stays put while knobs turn.
- **Offers.** When the dough and pan don't suit each other, a panel under the knobs offers a bigger or smaller pan, two pans at once, batches (with the extra time), or a smaller recipe. It waits until the knob is let go. Until someone picks, the recipe says it won't all fit, and what batches would add.
- **Slack.** 10% too full still counts as fitting; it only offers fewer batches once 5% to spare, so it never flips back and forth.
- **Two pans at once** needs a full-size oven and light pans. Stones, lidded pots and small ovens take one. Cakes that used to start in "2 batches" now start in two tins. A 9-inch loaf tin is taken to hold a kilogram. These capacities are estimates.
- **Pancakes, flatbreads and frying** go round by round, so their time grows evenly with the amount.
- **Cooling** grows evenly with thickness instead of switching on at 14 mm.

## Dec 28, night: hole size and the lid
- **Hole size is its own knob.** Airiness is how light a loaf is; hole size is how big and uneven the holes are. Cake is airy with tiny holes. Water, gentle folding and fermentation open the crumb; kneading, fat, sugar and a tight roll in a tin close it.
- **Pan de cristal** joins as the open end of that scale, from six recipes.
- **The lid is a share of the bake,** shown in minutes, so it scales when the bake gets longer. It feeds rise, browning and crispness, and the knobs can move it. It counts only in an oven, in something with a lid. Over coals the lid carries the heat, so it stays on.
- **Lid on and lid off are separate steps,** except in batches, where they take turns.
- **A lid is suggested, never assumed,** for lean round loaves that lack one.

## Saved recipes and the pantry (Dec 28 2026)
- **Where they live:** the browser's own database (IndexedDB), under the site rather than MetaBread, so later parts can share them. The recipe being worked on is still kept separately.
- **Files:** Download all writes one JSON file. Adding from a file never replaces anything: an identical recipe is skipped and a changed one comes in as a copy. Files are read as untrusted: only known fields, only in range.
- **Reset** on a recipe opened from Saved goes back to the saved version.
- **The pantry is off until used.** Marking something turns it on. Then foods are made from what is there, with stand-ins named, and knobs, doorways, Surprise me and pan offers never bring in anything missing. Adding something by hand is always allowed and is pointed out.
- **Stand-ins** are judged by the model: a swap counts only if the result still works and is still recognized as the same food. Butter that is layered or rubbed in, and egg that is whipped, have none. The ratios are reasoned, not sourced.
- **Recipes from sites that refuse Claude** were taken out, and new pages are checked against each site's rules first.

## The guide (Dec 28 2026)
- **One front door:** the welcome page and the Guide window share the same content. On the welcome page the Guide link scrolls to it; anywhere else it opens over the page and closing it changes nothing.
- **A real knob, not a picture of one:** Crispness on egg noodles, run by the same engine on a recipe of its own. It never touches the recipe being worked on.
- **No tour:** nothing points at buttons or has to be clicked through. The details are folded shut.
- **Choose a vibe is its own screen (Van):** nine knobs, and the food they add up to. Knobs someone sets stay where they were put; the rest follow the food. The mood buttons remain as filters in the food grid.
- The same knobs always give the same food, whatever order they were turned in. Up to four near foods are adjusted toward the vibe and the closest wins.

## Size, units and planning
- Recipes are always kept in grams and °F. Units only change the words, so switching back and forth never alters a recipe.
- Cup weights come from King Arthur's chart. Safety temperatures always round up in °C.
- A serving is 75 g of flour. That is a judgment, and it is only a way to choose a size.
- Allergens other than flour are listed. Wheat isn't, because every recipe has flour.
- Planning for a time to eat works backward from the steps. If there isn't enough time, it offers a quicker recipe and never makes one unasked.
- "Rest it overnight" adds 12 hours in the fridge and an hour to the second rise, because the dough comes out cold. What it rises in that time comes off the first rise, so it isn't overdone by morning. The 12 hours and the extra hour are judgment, not measured.
- It is offered beside "Plan for a time", because that is where people look when the day is too short. It only shows for dough that rises and isn't chilled already.
- With a time to eat chosen, "Start now" lets the fridge fill the gap, from 6 to 48 hours. If the fridge rest was added for timing, picking a time does this by itself, because the person has already said they want to start now and bake later. Undo puts it back.
- Fridge time moves an hour at a tap. Five at a time skipped 12.

## Timers
- Timers survive a reload, but the page must stay open to ring. A static site can't wake a closed phone.
- A timer belongs to its step. If the recipe changes how long that step takes, the timer moves by the same amount. Time already passed, and any added or taken off by hand, still counts. When cooking ends, its timers stop following.
- Moving a timer by hand never changes the recipe. "Took longer or shorter?" does that.
- The screen stays awake while cooking or timing, where the browser allows it.

## Bake log
- After cooking, a person can say how it turned out. "Less crisp than it said" shifts what that knob means for them, a little each time and never by more than 18 points.
- The shift is applied where knobs meet the screen, never inside the engine, so shared and saved recipes mean the same to everyone.
- Photos are shrunk and stripped of location before they are kept.

## Share links
- A link holds the recipe's actual values, not the food's name, so it survives later changes to the model.
- The codes in `link.ts` may only be added to at the end. A test holds them in place.

## Offline
- The page comes from the network when there is one, so new versions show up at once. Everything else comes from the copy kept on the device.

## Publishing
- The workflow checks every push but publishes only when the repository variable `PUBLISH` is `true`. Pushing can't put the site online by accident.

## Heating up
- Heating usually overlaps a rise or rest, so the recipe asks for it during that step, not after it.
- A Dutch oven, bread oven or cloche gets 40 minutes and a stone or steel 45, inside the oven.
- A bread oven is its own vessel: a cast iron base with a domed lid, for use inside an oven. Its scores nearly match a Dutch oven's, but the dough is set down, not lowered in.
