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
