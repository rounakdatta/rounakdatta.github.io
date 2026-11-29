# rounak.taptappers.club

Rounak Datta's site: notes, projects, photos and a fitness journal. Built with [Astro](https://astro.build)
in `site/`, deployed to GitHub Pages by `.github/workflows/site.yml` on every push to `main`.

```sh
cd site && npm ci
npm run dev        # http://localhost:4321
npm run build      # into site/dist
npm test           # against the build: CHROME_PATH=… if Playwright has no browser of its own
```

## Writing

| to add | put it in | notes |
|---|---|---|
| a note | `site/src/content/notes/<slug>.md` (or `.mdx`) | `title`, `date`, optional `description` (the link preview) and `tags`. `draft: true` keeps it off the site entirely. |
| a photo in a note | `site/src/assets/images/…`, then `![what it shows](../../assets/images/x.jpg "caption")` | Alone in a paragraph it becomes a captioned figure; it is resized and served as AVIF. |
| a margin note | a markdown footnote, `[^1]` | Sits beside its line on a wide screen and opens in place on a phone. In MDX, `<Sidenote>…</Sidenote>` does the same. |
| an album | `site/src/content/photos/<slug>.md` | A `title` and `photos: [{ src, caption, alt }]`, paths relative to the file. Every album hangs on the one Photos page, as a strip that drifts sideways. |
| a project | `site/src/content/projects/<slug>.md` | `title`, a one-line `description`, `github`/`url`, a `logo` and how it sits in its tile, `logoStyle`: `icon` (an app icon, edge to edge), `drawing` (made for white paper) or `mark` (an SVG that styles itself for dark mode); required with a logo. `note` links a note on this site about it (`/notes/godfs/`). |
| a book | `site/src/content/books.yaml` | The Reading page lists them by shelf once there are any. |
| a fitness chapter | `site/src/data/fitness/chapters.json` | A Strava activity `id` (or `ids` for a trek walked over days), a `slug`, `title` and `tagline`. Optional: `place` (otherwise looked up from the route), `photos` (otherwise the activity's own), and `publicStart` to draw a route whole even though it starts at one of your regular places (routes are drawn whole anyway, except an end at home: see `site/scripts/privacy.mjs`). Then run the two commands below. |
| a note in the calendar | `site/src/data/fitness/milestones.json` | `text` (`\n` breaks a line), `position` (`above` or `below` the days), and when, as exactly as it is known: a `date`, `dates` for one note about two days, a `week` (any day in it), or a `month` (`"2022-07"`). Every day named is ringed; a date that isn't real stops the build. |

## The fitness journal

One page: the two distances, a card for every chapter (its map, with the photos dealt onto it so they
leave the route in view), and every day since the first ride, in a strip that drifts sideways with
notes pencilled on it.

`npm run strava` pulls every activity, and each new chapter's route, elevation and photos, from
Strava. `npm run plates` draws each chapter's map once, in the site's paper and ink, light and dark,
landscape for wide screens and portrait for phones, with MapLibre over OpenFreeMap tiles; the page
shows the picture and draws the route over it, so it loads no map library at all. A weekly workflow
(`.github/workflows/strava.yml`) does both once the Strava secrets it describes are set.

## Checks

`npm test` holds every page to four screens (320 and 390 phones, a phone on its side, a laptop) and
fails on: a page wider than the screen, a link or image that goes nowhere or redirects, a missing
link preview, an image more than twice the size it is shown at, anything that moves under reduced
motion, a page over its weight budget, or any request to another site.
