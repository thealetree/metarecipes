# MetaRecipes, starting with MetaBread: full build plan, look first

## Context
`metabread-prompt.md` asks for one continuous flour-recipe space as an open-source static app. Two single-food prototypes exist (`noodle-lab.html`, `focaccia-lab.html`). Their behavior is good. Their look (full-width color bands, 12–13 sliders always visible) is not what Van wants.

**Van's decisions**
- The plan covers all of MetaBread, but the look is settled before the engine.
- Style: minimalist, abstracted Scandinavian kitchen. Clean, crisp, colorful. **No skeuomorphism.** This replaces any literal reading of "knobs should feel like good kitchen hardware": precise behavior, flat shapes.
- First round: three mockup directions, each with a different color pair.
- Result knobs are flat round dials.

Once approved, this becomes `docs/PLAN.md`, which completes step 1 of the prompt.

## Stages and stopping points

| Stage | Result | Stops for Van? |
|---|---|---|
| 0 | Repo set up, plan and decisions saved | No |
| 1 | Three mockup directions, then one refined | **Yes: pick, then approve** |
| 2 | Engine holding five landmarks | **Yes: does one model hold all five?** |
| 3 | Real main screen for those five | **Yes: phone and desktop screenshots** |
| 4 | All 28 landmarks and remaining features | Only if a choice changes the product |
| 5 | Polish, accessibility, offline, deploy workflow | **Yes: before anything goes to GitHub** |

## Stage 0: Setup
- `git init`; move both HTML files unchanged into `prototype/`, where the prompt expects them.
- Add `docs/PLAN.md` and `docs/DECISIONS.md`. Small local commits throughout. No remote or push without Van's go-ahead.

## Stage 1: The look

**Where:** a private Claude Design artifact, with sources kept in `design/`. These are static mockups with sample numbers, not a working app.

### Rules shared by all three directions
- **Surface:** white, generous space, thin rules instead of cards. Birch is one flat pale tone, with no wood grain.
- **Shape:** circles, rectangles, half-rounds and straight lines. No gradients, shadows, bevels or textures.
- **Type:** one sturdy open-licensed sans, self-hosted in the app. Large tabular numbers, short plain labels.
- **Color has a job:** strong color = *what you set*. Bright secondary = *what moved in response*. Stage colors appear only in the timeline and matching steps. Bright colors are fills; text on them stays dark enough for AA. Nothing relies on color alone.
- **Dial:** flat disc, one notch, big number, label beneath. Drag sideways to turn, so vertical swipes still scroll. Tap the number to type; arrow keys work. The starting value stays as a small tick, and an unreachable target shows as a hollow mark.
- **Ingredient or technique:** one row with a simple shape, name and amount. Tap to toggle; an "on" row opens its own amount control and lock. Changed rows show `70 → 76%`.
- **Timeline:** width follows duration on a compressed scale, so a 3-minute boil stays visible beside a 24-hour proof. Hands-on time is solid, waiting time is pale.
- **Illustration:** one abstract cut-paper drawing.

### The three directions

| | Idea | Colors | Main screen |
|---|---|---|---|
| **A. Worktop** | Calm and orderly | Tomato + sky | Food sits on one horizontal line; six dials in a strict grid below |
| **B. Shelf** | Ingredients as the heroes | Spruce + marigold | Ingredients are simple shapes on a shelf; off items are outlines, on items are filled |
| **C. Cut paper** | Boldest and most graphic | Cobalt + coral | Oversized food shape and numbers, with dials set around it |

Colors and layouts can be mixed when choosing.

### What gets drawn
1. **Round 1:** the main screen in A, B and C at 360 and 1280 px, showing focaccia.
2. **Van picks or mixes.**
3. **Round 2, chosen direction:** focaccia, egg noodles and pancakes in the same layout; a dial mid-turn with changed values; an unreachable target with suggestions; "More" open; cook mode; dark theme.
4. **Approved result:** color, type and spacing tokens plus component rules in `design/README.md`, reused by the app.

### Main screen content, in order
Name line ("Close to focaccia, drifting toward ciabatta") → illustration → time and "eat at" line → six dials → what's in it → recipe. Search, pantry, saved recipes, all controls and "How sure is this?" are each one tap away. On desktop, controls sit left and the recipe right.

## Stage 2: The engine

**Stack:** Vite, strict TypeScript and Solid, because it updates only the values that changed without re-rendering the screen, which suits live dragging. Vitest for tests.

```
packages/engine/   pure TypeScript, no UI or bread knowledge
packages/pantry/   shared ingredients and their composition
packs/bread/       controls, traits, rules, landmarks, step modules, sources
app/               Solid interface
tests/e2e/         Playwright
```
An import check fails the build if the engine imports from the pack or app.

### State
```ts
type State = {
  v: number; packs: PackId[]          // only 'bread' for now
  on: Record<ControlId, boolean>
  amount: Record<ControlId, number>   // kept while off, so toggling back restores it
  locks: ControlId[]
  timeCeiling: number                 // minutes
  scale: { by: 'servings' | 'flour' | 'pan'; value: number }
}
```
- Amounts are percent of **total flour, including flour in the starter**. This settles the prototypes' two different starter definitions.
- Each ingredient has a composition (water, fat, sugar, protein, starch). Hydration is always calculated from it.
- Pantry, units and personal taste adjustments are stored separately from the recipe.

### Controls
- **Flours:** bread, all-purpose, cake, whole wheat, spelt, rye, semolina, other.
- **Liquids and enrichments:** water, milk, eggs, butter, oil, sugar, honey.
- **Raising and flavor:** yeast, starter, baking powder, baking soda, salt, acid, malt, seeds, herbs, add-ins.
- **Techniques:** autolyse, fold, knead, laminate, rest, cold proof, preferment, scald, cream, whip eggs, sheet, extrude, shape.
- **Cooking:** bake, boil, steam, griddle, deep fry, pan fry, each with temperature and time. Boil then bake means both are on.
- **Heat:** source and surface, described below.
- **Conditions and tools:** pan size and rated temperature, mixer, kitchen temperature, altitude, time available.

### Traits
Nineteen, approved by Van on Dec 27 2026:
- **Texture:** stretchiness, chewiness, airiness, tenderness, moistness, flakiness, silkiness, thickness.
- **Outside:** crispness, browning (the prompt's "crust").
- **Flavor:** tanginess, sweetness, richness, earthiness, smokiness.
- **Practical:** keeping quality, forgiveness (the prompt's "ease"), effort, time available.

Time available is a ceiling, not a score. Each of the others is a smooth 0–100 function built from shared intermediate values (gluten strength, dough wetness, fermentation, gas, fat shortening, browning, surface dryness), not a formula per food. The six shown are those with the most room to move now, with some stickiness so dials don't swap mid-use.

### Solver
- Start from `solve()` in the prototypes: damped least squares with bounds, an active set and time as a ceiling.
- **Silent toggles fixed:** a control that is on has a minimum above zero, so solving cannot switch it off.
- **Drag back is exact:** every move is calculated from the gesture's starting state, and returning to the start value returns that same state.
- **Blocked targets:** report the value reached and the limiting controls, locks or time.
- **Suggestions:** a small beam search over one or two toggles, scored by gain, added time and effort, returning up to three. It never applies them.
- **Safety beats locks:** each override returns a reason that the interface must show.
- **Speed:** calculate time from numbers only. The prototype rebuilds the whole recipe text at every solver step. Move to a worker if measurements require it.

### Heat source (added by Van, Dec 27 2026)
Heat is a variable like any ingredient. Three separate choices combine: **source** (where the heat comes from), **surface** (what the food sits on or in), and **method** (bake, boil, griddle and so on).

- **Sources:** home oven, convection oven, toaster oven, air fryer, pizza oven, gas, electric or induction stovetop, electric griddle, grill, campfire flame, coals, camp stove.
- **Surfaces:** hot rock, baking stone or steel, cast iron, sheet pan, metal pan, ceramic or glass dish, Dutch oven, pot, steamer, grill grate, directly on coals.

**The engine never branches on a source's name.** Each source and surface is data with the same properties, so adding one means adding a row:

| Property | Why it matters |
|---|---|
| Temperature range, and how precisely it can be set | A campfire has no dial |
| Heat from below, above and moving air | Drives bottom crust, top browning and drying |
| Heat storage and recovery | A thick rock or cast iron stays hot when dough lands |
| Steam kept in | Affects rise and crust |
| Evenness | Decides whether to turn or flip |
| Usable size | A toaster oven limits batch and height |
| Warm-up time | Counts toward time available |
| Smoke | Adds flavor |

**What changes in the recipe:** thickness, water, batch size, temperature, time, flipping or turning, covering, preheating and doneness cues.
- With no thermostat, steps lead with what to look and feel for, use wider time ranges, and give a simple heat test.
- If a food can't work on the chosen heat, the app says why and gives the smallest change, such as a lid, a thinner shape or a pot for boiling.
- Switching heat keeps the food's traits as close as it can and shows what shifted.
- The source is a toggle, so the solver may suggest another but never switches it silently. The pantry remembers which ones a person has.
- Live correction covers heat too: fire too hot, bottom browning too fast, oven running cool.

**Safety rules to check against official sources before writing:** rocks that can burst when heated, charcoal and fuel stoves used indoors, glass or ceramic on direct flame, pan ratings, and clearance from toaster-oven elements.

**Tests:** run each of the five landmarks on every source and surface pairing. Each must give a makeable recipe within the equipment's limits, or a clear refusal with a fix.

### Live correction while cooking (added by Van, Dec 27 2026)
The recipe stays adjustable from first ingredient to last step. If too much or too little goes in, the person taps that amount, enters what really happened, and the rest rebalances.

- **What's done is fixed.** A cooking session records the actual amounts, times and temperatures so far. An ingredient already in can go up but never down, and a finished step can't be undone. These are hard limits for the solver.
- **Only what's left can move:** ingredients not yet added, more of those already in, and later rests, shaping and cooking.
- **Up to three choices, never a silent change.** Usually *match it* (scale the rest for the same food, slightly bigger) and *leave it* (keep the batch and show how the result shifts). Each states what to add and what changes.
- **Too little** is a simple top-up while it can still be mixed in. Later, the engine offers what still works, or says plainly that nothing does.
- **Slips in time and temperature count too,** such as a rise that ran long or an oven that ran cool.
- **Limits still apply:** food safety, and whether a bigger batch fits the pan.
- The original recipe is kept, so a slip can be undone or saved as a new version.

```ts
type Session = { recipe: State; step: number; actual: { id: ControlId; amount: number; atStep: number }[] }
```

**Tests:** for every landmark, over- and under-pour each ingredient at each step. No choice may ask to remove something already in, change a finished step, or break a safety rule. "Match it" must bring hydration, salt and fat ratios back to within 2 percent, or say why it can't.

### Steps
Each technique is a module with prerequisites, inputs, duration range, look-or-feel cue and safety notes. The compiler orders them. A state that can't work returns one plain sentence and the smallest fix.

### Research
Before writing formulas, collect sources for the five landmarks, the main trait rules and food safety (official sources such as USDA and FDA). Store links beside the data and mark every rule `sourced`, `reasoned` or `guess`.

**Five landmarks:** egg noodles, focaccia, bagels, pancakes, shortcrust. If one model can't hold them, I report what broke before patching around it.

### MetaRecipes is the site, MetaBread is its first part
Decided Dec 27 2026. None of the later parts are being built now, and the app never shows empty or "coming soon" sections.
- **One site, one app.** The repository and web address are `metarecipes`. Shared links start with their part, such as `/metarecipes/#bread/...`.
- **MetaBread opens directly** while it is the only part. Its name stays in the header. A way to switch parts appears only when a second one exists.
- **Saved recipes, pantry, units, install name and offline storage belong to MetaRecipes,** so later parts share them.
- **Ids carry their pack,** such as `bread:knead`, so packs and shared links never collide.
- **Ingredients live in one shared library,** outside `packs/bread/`, described by composition.
- **A finished recipe can be an ingredient.** Its result has a composition too, so beer can go in bread and cheese on pizza.
- **Shared knob names keep one meaning** across packs. A pack may add its own.
- **A pack can bring its own steps, safety rules and timescale,** from minutes to months.

**Later parts, chosen by Van:** beer, wine, cheese, ferments (kimchi, pickles, miso), soups and sauces, chocolate, ice cream. Beer is the suggested second part, because it shares grain, malt, yeast and fermentation with bread.

**Ingredient pages, also later:** potato, egg, corn and others. These are views across all packs, not packs of their own.

## Stage 3: Main screen
- Build the approved design for five landmarks: dials, toggles, locks, live name, timeline, recipe, undo, redo, reset, surprise me.
- **Illustration:** one drawing generator that takes form (strands, sheet, slab, round, ring, pocket), width, height, crumb, crust and color. Values within a form change smoothly; form changes cross-fade, or switch at once with reduced motion.
- Self-hosted fonts, light and dark themes, configurable base path.

## Stage 4: The rest
Work in this order, committing each:
1. The 28 landmarks below with sources, plus search. Groups are optional filters only.
   - Noodles: egg noodles, hand-pulled noodles. Dumplings and steamed: dumpling wrappers, steamed buns.
   - Flatbreads: flour tortillas, roti, naan, pita, pizza, campfire bannock. Pan breads: focaccia, ciabatta.
   - Loaves: rustic loaf (sourdough), baguette, sandwich loaf, brioche. Boiled then baked: bagels, soft pretzels.
   - Quick breads: biscuits, soda bread. Griddled: pancakes, crêpes. Crisp: crackers.
   - Pastry: shortcrust, croissants. Cakes: sponge cake, butter cake. Fried: doughnuts.
2. Pantry and the most useful missing item.
3. Toggle suggestions in the interface.
4. Recipe scaling, grams/ounces/volume, °F/°C, allergens, "eat at" planning.
5. Cook mode with timers, screen wake lock and live correction.
6. IndexedDB saving, JSON import and export, bake log and taste adjustments.
7. Share links that store actual recipe values under fixed, append-only ids, with a version number. The recipe in an old link survives later model changes.

## Stage 5: Finish
WCAG 2.2 AA pass, installable offline app, README, CONTRIBUTING, MIT and CC BY 4.0 licenses, and a GitHub Actions workflow for checks, tests, build and Pages deploy. The workflow is written but not pushed until Van approves.

**Hosting,** matching Van's KLADG and sighlo repos: push to `main`, GitHub Actions builds with `npm ci`, and only the built `dist` folder is published. Type checks and tests must pass first. The address is `https://thealetree.github.io/metarecipes/`, so the base path is `/metarecipes/`. It stays one setting, in case a custom domain comes later. Browsers tie saved recipes to the site's address, so a later move needs a prompt to export and re-import them. Name browser storage `metarecipes-*`, since Van's other `thealetree.github.io` sites share that address. Turn on enforced HTTPS.

## Three riskiest assumptions
1. **One trait model can describe noodles and cake alike.** Tested in stage 2 with five very different foods.
2. **Any mix of toggles can become sensible steps or an honest refusal.** Tested with ten thousand random states, plus reading a sample myself, since tests can't judge whether steps make sense.
3. **One abstract drawing can stay recognizable across all forms.** Tested in mockup round 2, before engine work depends on it.

Trait scores remain estimates, and only real baking can confirm them.

## Verification
- **Stage 1:** render every mockup headlessly at 360 and 1280 px, in both themes for the chosen direction. Check contrast, clipping and target size.
- **Engine:** the prompt's tests 1–6 in Vitest, including ten thousand random states from a fixed seed.
- **App:** the prompt's test 7 in Playwright at 360, 768 and 1280 px: keyboard only, offline reload, shared link, and reload from `/metarecipes/`. Add automated accessibility checks.
- **Limits:** the build fails above 200 KB of compressed JavaScript. Dragging is profiled with a slowed CPU; a real phone check is still needed to confirm 60 fps.
- All testing is headless. No windows, tabs or focus changes on Van's Mac.

## First actions after approval
Stage 0, then round 1 of the mockups. Stop and show Van A, B and C.
