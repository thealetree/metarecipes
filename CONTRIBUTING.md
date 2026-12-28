# Contributing

Bakers are as welcome as programmers. "I made this and it came out too wet" is one of the most useful things you can send: include the share link, what you changed and what happened.

Before sending a change, run `npm run check`, `npm test` and `npm run e2e`.

## Add a food
Data only.

1. Read at least six published recipes from several sites. Check that each site allows automated reading if you use a tool. Add their names and links to `docs/recipes.json`.
2. Turn the amounts into percent of all flour. Count the flour in a starter.
3. Add one `food(...)` line to `packs/bread/src/landmarks.ts`, using the middle of what you found. The last pair of numbers is the shortest and longest cooking time those cooks give.
4. Add its look to `LOOK` in the same file. Reuse an existing drawing, or add one in `app/src/Art.tsx`.
5. Add the number of recipes and sites, and the middle half of each amount, to `packs/bread/src/typical.ts`.

The tests then check that it can be made, that it is recognized as itself and that its cooking time falls inside your range. A few tests count the foods, so update those numbers.

## Add an ingredient
Data only, unless it behaves in a new way.

1. Add what it is made of, per gram, to `packages/pantry/src/index.ts`, with any allergens.
2. Add its control and range to `packs/bread/src/controls.ts`, and its id to `INGREDIENTS` (and to `FLOURS` if it is one). A flour also needs a line in the flour table at the top of `packs/bread/src/dough.ts`: how strong its gluten is, how much water it drinks and how much bran it has.
3. Add its id to the **end** of `CONTROL_CODES` in `packs/bread/src/link.ts`. Never reorder that list: every shared link depends on it.
4. Add the weight of a cup to `packs/bread/src/say.ts`, and a line of help to `app/src/tips.ts`.
5. If something can stand in for it, add that to `INSTEAD` in `packs/bread/src/stock.ts`.

Water, fat, sugar, protein and starch then flow through the model. Anything more, such as raising dough or adding acid, needs a rule in `dough.ts` or `traits.ts`.

## Add a technique
This one takes some code: a control in `controls.ts` (and its code in `link.ts`), when it happens and how long it takes in `plan.ts`, its words in `write.ts`, what it does to the dough in `dough.ts`, and any limits in `rules.ts`.

## House rules
- **Say where a number comes from.** Mark it in `docs/RESEARCH.md` as read, seen only in a summary, or reasoned.
- **Safety rules need an official source,** and they win over everything else, including locked amounts.
- **Nothing changes silently.** If the recipe moves something a person set, the screen says so.
- **Plain words.** Write for someone with flour on their hands.
