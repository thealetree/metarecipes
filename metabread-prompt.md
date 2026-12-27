# Build MetaBread

Build **MetaBread**, an open-source static web app for making anything from flour: noodles, flatbreads, focaccia, sourdough, bagels, pancakes, biscuits, crackers, cakes, dumplings, and things with no name yet. It is one continuous recipe space, not a collection of recipes. I will host it on GitHub Pages.

Two working prototypes are in `prototype/`: `noodle-lab.html` and `focaccia-lab.html`. Read both first. Keep what works (linked sliders, sensation knobs, locks, time ceiling, live steps) and generalize it. Don't copy their look or their hard-coded formulas.

## The core idea

Everything is a control in one shared state:

- **Ingredients:** flours, water, milk, eggs, fats, sugars, salt, yeast, starter, baking powder and soda, acids, malt, seeds, herbs, add-ins.
- **Techniques:** autolyse, folding, kneading, laminating, resting, cold proofing, preferment, scalding flour, creaming, whipping eggs, sheeting, extruding, shaping.
- **Cooking:** bake, boil, boil then bake, steam, griddle, deep fry, pan fry, plus temperature, time and steam.
- **Tools and conditions:** baking stone, Dutch oven, metal or ceramic pan (with maximum safe temperature), mixer, kitchen temperature, altitude, time available.

Each control is a **toggle** (in or out), and most have a **knob** (how much) once toggled on.

There are no required categories. Named foods are **landmarks**: points in the space with a name. Show the nearest ones live, such as "Close to focaccia, drifting toward ciabatta". Tapping a landmark jumps there. Categories only appear as optional filters in search.

## Two directions, one screen

- **Forward:** toggle ingredients and techniques, turn their knobs, and see what you're making and how it will feel.
- **Backward:** turn meta knobs for the result, and the ingredients and techniques rearrange to reach it.

People switch between the two at any moment with no mode button.

**Meta knobs:** stretchiness, chewiness, airiness, tenderness, crispness, crust, tanginess, sweetness, richness, earthiness, moistness, flakiness, keeping quality, ease, effort, and time available. Show about six that matter for the current state, with the rest behind "More".

**How backward solving treats toggles:** knobs may move continuously by themselves. Toggles must never flip silently. When a target can't be reached with the current toggles, offer up to three suggested changes, each with its effect and its cost, such as "Add a cold proof: tang 45 to 70, adds 12 hours". The person taps one to accept it.

**Pantry:** people mark what they have. The solver uses only those items, and names the one missing item that would help most.

## Behavior to keep from the prototypes

- Any control can be locked. The solver works around locks.
- Time available is a ceiling. Meta knobs stay under it. Directly moving a control may raise it.
- Each drag is computed from the state at the start of that drag, so dragging back returns exactly to where it began.
- Controls that moved in response are visibly marked, with before and after values.
- If a target is out of reach, say how far it got and what is blocking it.
- Water already in starter, eggs, milk and butter counts toward hydration.
- Undo, redo, reset, and "surprise me" (always a makeable result).

## Engine

Write it as a pure TypeScript package with no UI imports, fully unit tested.

- `Control`: id, kind, unit, range, scale (linear or log), step, default, and an `enabledWhen` rule.
- `Trait` (meta knob): a smooth function from state to 0 to 100.
- `Coupling`: a rule that adjusts related controls when one moves directly, for example more whole grain raises water.
- `Constraint`: a hard rule that wins over locks, such as food safety, equipment limits and physical limits.
- `Landmark`: a named state with sources.
- `Solver`: damped least squares over unlocked numeric controls, with bounds and an active set. The prototypes have a working version. Add a small beam search over toggles that only produces suggestions.
- `StepCompiler`: turns any state into an ordered method. Build steps from technique modules with prerequisites, so unusual combinations still give a sensible order.

Any state must give one of two results: a coherent, makeable recipe, or a plain sentence saying why it won't work and the smallest change that fixes it. Never show nonsense steps.

**Design for more cookbooks.** MetaBread is the first data pack on a generic engine. Keep all bread knowledge in `packs/bread/` so that a later MetaSoup or MetaFerment could reuse the engine and UI. Don't build other packs now.

## Accuracy

- Research the food science and landmark formulas before writing them. Use trustworthy baking sources, and store the source link with each landmark and each model rule.
- Ingredient quantities are facts, not expression, but write every description and step in your own words.
- Trait scores are estimates. Mark each rule as `sourced`, `reasoned` or `guess`, and make this visible in an unobtrusive "How sure is this?" panel. Never present a guess as tested.
- Give times as ranges, and always pair them with a cue to look or feel for.
- Use weights first in grams, with an ounce and approximate volume option. Support Fahrenheit and Celsius.

**Food safety constraints, checked against official sources:** egg or dairy doughs left warm, eating raw flour or dough, internal temperatures, hot oil, and pans above their rated temperature. A cold ceramic or glass dish must never go directly onto a hot stone. Show allergens for the current state.

## Recipe view

- It opens with a color-coded stage timeline: each stage's duration, the total time, hands-on time, and "start now and eat at 5:53 PM", or "to eat at 6:00, start at 2:35".
- Every step contains the quantities needed in that step, so nobody scrolls back up.
- Cook mode: one large step at a time, timers, and the screen kept awake where supported.
- Scale by servings, flour weight or pan size.
- After baking, people can log a rating, notes and a photo. They can also nudge a trait ("less tangy than predicted") to adjust their own local model. Make that adjustment visible and resettable.

## Look and feel

Bright, clean, modern Scandinavian kitchen: practical, friendly, affordable good design. Think of a well-made flat-pack kitchen in morning light.

- White surfaces, lots of space, pale birch as a small accent, and one confident strong color plus one bright secondary. Use color mainly to carry meaning, such as timeline stages.
- One sturdy, highly readable sans-serif. Large numbers. Short labels in plain words.
- Simple line drawings in the spirit of a wordless assembly manual for techniques. Draw them as original SVGs.
- One live illustration of the current result that responds to the state: shape, height, crumb, color and crust.
- Knobs should feel like good kitchen hardware: tactile, precise and quiet.
- Do not use any real brand's logo, name, typeface, product names or mascots.
- Avoid gradients, glass effects, heavy shadows, dashboards full of cards, emoji icons and marketing copy.

**Simple beats complete.** A first-time visitor sees one illustration, a few knobs, the ingredients that are on, and the recipe. Everything else is one tap away. If a screen feels busy, remove something.

Design for a phone first, held in one floury hand: large targets, no horizontal scrolling, and knobs that don't trap page scrolling. Then use the extra width on desktop to keep controls and recipe side by side.

Meet WCAG 2.2 AA. Every knob works by keyboard and screen reader and can be typed into. Respect reduced motion. Include a dark theme.

## Technical requirements

- Vite, TypeScript in strict mode, and a light UI layer. Choose between Svelte, Preact and Solid, and give your reason in one sentence. Keep dependencies few.
- Fully static. No backend, accounts, analytics, trackers, cookies or API keys.
- Local first: save recipes and logs in IndexedDB, with JSON import and export.
- Share a recipe through a compact, versioned URL hash. Old links must keep working after the model changes.
- Installable as a PWA and usable offline. Self-host the fonts.
- Works from a project subpath (`https://USER.github.io/metabread/`), including reloads. Make the base path configurable.
- A GitHub Actions workflow runs type checks, tests and the build, then deploys to GitHub Pages.
- Under 200 KB of compressed JavaScript. Dragging a knob stays at 60 fps on a mid-range phone; move the solver to a worker if needed.
- MIT license for code and CC BY 4.0 for recipe data. A README and a short CONTRIBUTING guide that shows how to add an ingredient, a technique and a landmark by editing data only.

## Tests that must pass

1. From each landmark, moving a trait to 20 and to 80 either reaches it within 5 points or reports what blocked it.
2. Ten thousand random valid states give no NaN, no negative ingredients, no broken constraints and no missing step prerequisites.
3. Ingredient weights add up to the stated dough weight, and hydration matches when recalculated from the ingredient list.
4. Each landmark's formula matches its source within 2 percent.
5. Dragging any control away and back in one gesture restores the exact state.
6. No locked control changes unless a safety constraint requires it, and the interface says so when it happens.
7. Playwright checks at 360, 768 and 1280 px wide, including keyboard-only use, offline reload and a shared link.

## How to work

1. Read the prototypes. Then write `docs/PLAN.md`: the control list, trait list, state schema, solver approach, and the three riskiest assumptions. Show me the plan and wait for my approval.
2. Build the engine with tests and five very different landmarks: egg noodles, focaccia, bagels, pancakes and shortcrust. If one model can hold those five, the idea works. If it can't, tell me what broke before you patch around it.
3. Build the main screen for those five. Show me phone and desktop screenshots and wait for my feedback on the look.
4. Expand to about 25 landmarks, the pantry, toggle suggestions, cook mode, saving and sharing.
5. Polish, accessibility, offline support, then the deploy workflow.

Commit in small, working steps. Look at the running app yourself after each interface change. Ask me when a choice would change what the product is; decide smaller things yourself and note them in `docs/DECISIONS.md`.

Start with step 1.
