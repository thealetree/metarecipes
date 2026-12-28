# MetaRecipes

A recipe that follows you. Say how you want something to turn out, and the ingredients, times and steps change to match.

**MetaBread** is the first part. It treats every flour food as one continuous space, from noodles to loaves to cake, with 38 familiar foods as places to start.

![The welcome page](docs/screens/welcome-1280.png)

## What it does
- **Turn a knob** such as chewiness or crispness, and the whole recipe follows. Turn far enough and it becomes another food.
- **Change anything directly:** ingredients, heat, pans, shape, size. The knobs show what that does.
- **Cook from it,** one step at a time, with timers. If too much of something goes in, it works out a fix.
- **Keep it yours:** save recipes, note how a bake went, and share an exact recipe as a link.

It is a static site with no accounts and no tracking. Everything you save stays in your browser, and it works offline after the first visit.

## How far to trust it
Starting amounts come from the middle of 357 published recipes. The knob scores are estimates built from what is known about flour. No one has baked every combination, so trust your eyes over the clock. Sources, and which ones were read directly, are in [docs/RESEARCH.md](docs/RESEARCH.md).

## Run it
You need Node 22 or later.

```bash
npm ci
npm run dev
```

| Command | What it does |
|---|---|
| `npm run check` | Types, and that the engine knows nothing about bread |
| `npm test` | Engine tests |
| `npm run build` | Builds to `dist/`, and stops if the JavaScript passes 200 KB compressed |
| `npm run e2e` | Builds, then tests in headless Chrome |

To serve it from another path, set `BASE`, for example `BASE=/ npm run build`.

## Where things are
| Folder | Contents |
|---|---|
| `packages/engine` | The solver, blending and live correction. No food knowledge |
| `packages/pantry` | What each ingredient is made of |
| `packs/bread` | Controls, knobs, rules, foods and steps for flour |
| `app` | The site, in Solid |
| `docs` | [Plan](docs/PLAN.md), [decisions](docs/DECISIONS.md), [research](docs/RESEARCH.md) |

## Publishing
`.github/workflows/site.yml` checks every push. It publishes to GitHub Pages only after you choose **GitHub Actions** under Settings → Pages and set a repository variable named `PUBLISH` to `true`.

## License
Code is [MIT](LICENSE). Recipe data is [CC BY 4.0](LICENSE-DATA.md). To help, see [CONTRIBUTING.md](CONTRIBUTING.md).
