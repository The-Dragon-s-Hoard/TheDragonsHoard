# Philip R. McDavid-Hodder — personal developer site

A personal developer site built with **Vite + TypeScript + vanilla CSS**: the home page, a case
study for each project that has one (`/work/<id>/`), a résumé page with a PDF printed at build time
(`/resume/`), and a 404 page. No UI framework, no CSS framework; the only third-party script is
GoatCounter's cookie-free visit counter. Every page is **pre-rendered at build time** from one
content file, so the HTML is crawlable, renders without JavaScript, and has no layout shift. About
11 KB of JavaScript (compressed) adds the interactions; the motion effects (about 34 KB) load after
the page has appeared.

## Requirements

- Node.js **22.18+** (the repo is developed on Node 26; scripts in `scripts/` run TypeScript directly
  through Node's built-in type stripping)
- npm 10+

## Setup

```bash
npm install
npx playwright install chromium   # the build prints the résumé PDF with it; the tests use it too
npm run dev                       # http://localhost:5173
```

## Scripts

| Script              | What it does                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`       | Dev server with TODO markers visible. Restarts on content edits.                                                                                       |
| `npm run build`     | Re-measures Veldrune (`prebuild`), type-checks, builds every page to `dist/` (with `404.html`, `robots.txt`, `sitemap.xml`), then prints `resume.pdf`. |
| `npm run preview`   | Serves `dist/` at http://localhost:4173.                                                                                                               |
| `npm run lint`      | ESLint with type-aware TypeScript rules.                                                                                                               |
| `npm run typecheck` | `tsc --noEmit` in strict mode.                                                                                                                         |
| `npm run test`      | Vitest unit tests (content loader, utilities, rendering, color contrast).                                                                              |
| `npm run test:e2e`  | Playwright end-to-end tests (desktop + mobile). Builds and serves, or reuses a running preview.                                                        |
| `npm run qa:visual` | Checks overflow, touch targets, CLS and LCP at 6 widths; saves screenshots.                                                                            |
| `npm run brand`     | Regenerates the logo sizes and `apple-touch-icon.png` from `brand/`.                                                                                   |
| `npm run og`        | Regenerates the home page's link preview, `public/og-image.png`.                                                                                       |
| `npm run figures`   | Re-measures Veldrune into `src/content/veldrune-figures.json` (also runs before every build).                                                          |
| `npm run format`    | Prettier, writes changes. `format:check` only reports.                                                                                                 |

`qa:visual` expects a running preview: `npm run build && npm run preview` in one terminal, then
`npm run qa:visual` in another. Screenshots go to `test-results/screens/`.

## Editing content

**All copy and data lives in [`src/content/profile.ts`](src/content/profile.ts).** You should never
need to touch markup to change text.

- Strings, links and project entries are plain values. Field types are documented in
  [`src/content/types.ts`](src/content/types.ts).
- Anything you have not filled in yet is wrapped in `todo('note')`:
  - In `npm run dev` it shows as a dashed red **TODO** marker on the page.
  - In `npm run build` it is **left out entirely**, so visitors never see a placeholder. The build
    prints the remaining TODOs. To review a build with markers on, run `SHOW_TODOS=1 npm run build`.
- **Availability badge:** set `availability.open` to `true` or `false`.
- **Projects:** add, remove or reorder entries in `work.projects`. `status` is `'shipped'`,
  `'in-progress'` or `'concept'`. `link` and `image` are optional.
- **Project screenshots:** export a few widths at the card's 16:7 shape into `public/work/`,
  then add an image to the project. Veldrune's is the working example:

  ```ts
  image: {
    src: '/work/veldrune-1280.webp',
    srcset: { 640: '/work/veldrune-640.webp', 1280: '/work/veldrune-1280.webp' },
    alt: 'Veldrune’s Overview page in dark mode: …',
    width: 1280,
    height: 560,
  },
  ```

  Projects without an image show a monogram tile instead. Only add a screenshot once a
  project is far enough along to show.

  The card renders it with `srcset`, `sizes`, explicit dimensions and `loading="lazy"`.

- **Case studies:** give a project a `caseStudy` (a meta `description` and a strip of `figures`)
  and it gets a page at `/work/<id>/`, linked from its card and listed in the sitemap.
  `gallery` adds screenshots, shown on that page and in the card's dialog.
- **Résumé:** `/resume/` is built from the same content: `resume.summary`, each project's
  `period` and `highlights`, the core technologies, focus areas and `credibility.education`.
  The build prints it to `dist/resume.pdf` (`scripts/resume-pdf.ts`), which downloads as
  `resume.pdfName`. There is no PDF to export by hand.
- **Domain:** set `site.url` (no trailing slash). It drives the canonical URL, Open Graph tags,
  JSON-LD and the sitemap. Then run `npm run og` so the link preview shows the right domain.

### Veldrune figures

The numbers quoted about Veldrune (commits, tests, migrations, Edge Functions, feature areas)
are measured, not typed: `scripts/veldrune-figures.ts` reads the Veldrune repository before every
build and records them in `src/content/veldrune-figures.json`, which is committed. It reads a
working copy at `$VELDRUNE_DIR` or `../veldrune` if there is one, and otherwise clones the public
GitHub mirror. Counts that only grow are never lowered, so a mirror that lags behind cannot undo
a newer figure. `src/content/figures.ts` rounds them down for display ("350+").

The content is validated on every dev start, build and test run. Typos such as a bad email, a
duplicate project id or a missing image `alt` stop the build with a clear message.

## Brand and logo

The visual identity comes from the dragon logo. The palette in `src/styles/tokens.css` uses its
circuit green on a green-black background (a deep forest green in the light theme).

- **Source artwork** lives in `brand/` (`logo.png`, `logo-1024.png`). It is **not** in `public/`,
  so the multi-megabyte originals are never deployed.
- `npm run brand` generates the logo files the site serves from `brand/logo.png`:
  `public/brand/dragon-{96,192,256,480,720,1040}.webp` (header and hero) and
  `public/apple-touch-icon.png`. The link preview, `public/og-image.png`, has its own script,
  `npm run og`; case-study pages use their project's screenshot instead.
- `public/favicon.ico` is used as-is.
- The desktop hero panel is set by `hero.visual` in `profile.ts`: `'code'` (default, an
  `engineer.ts` card built from your real details) or `'logo'` (the dragon, large).
- The header shows the logo in a medallion whose centre sits on the header's bottom edge
  (geometry tokens `--header-h`, `--logo-gap`, `--logo-size` in `tokens.css`). Once the page
  scrolls, the medallion settles inside the header so the hanging part never covers content or
  catches taps meant for the page beneath. The hero shows it large on screens 1024px and wider only;
  phones never download it, so it cannot slow the first screen.
- To change the logo, replace `brand/logo.png`, run `npm run brand`, and update `brand.logo.width`,
  `height` and `alt` in `profile.ts` if they changed.

## Motion

Animation uses [Motion](https://motion.dev), the framework-agnostic engine from the Framer Motion
team (Framer Motion itself is React-only; this site has no React).

| Effect                                    | Where                                       | Loaded         |
| ----------------------------------------- | ------------------------------------------- | -------------- |
| Hero entrance (staggered rise + de-blur)  | CSS `@keyframes`                            | with the page  |
| Mobile menu stagger, case-study spring-in | `motion/mini` (WAAPI)                       | initial script |
| Scroll reveals, 60ms stagger, once        | `features/reveal.ts`                        | lazy chunk     |
| Spring scroll-progress bar                | `features/progress.ts`                      | lazy chunk     |
| Card tilt (≤4°), magnetic CTAs, press     | `features/pointer.ts`                       | lazy chunk     |
| Medallion hover lift and press            | `features/pointer.ts`                       | lazy chunk     |
| Hero panel parallax + pointer lean, count | `features/hero.ts`                          | lazy chunk     |
| Perched dragons                           | `features/dragons.ts`                       | lazy chunk     |
| Page loader (spinning coin)               | `features/loader.ts`                        | initial script |
| Back-to-top coin and progress ring        | `features/to-top.ts`                        | lazy chunk     |
| Spotlight wash + lit rims, hero circuit   | `features/spotlight.ts`                     | main bundle    |
| Pipeline and capability-board currents    | `features/pipeline.ts`, `features/board.ts` | lazy chunk     |

Rules the code follows:

- The headline never waits on JavaScript; the full spring engine loads after first paint, and
  each effect starts in a task of its own so a slow phone can still answer a tap.
- Scroll-linked effects animate whole transforms and opacity, which the browser can run off the
  main thread, and write values only to the elements that read them.
- Nothing loops on its own forever (WCAG 2.2.2). Movement follows scroll or the pointer.
- Pointer effects only run for a mouse or trackpad. Press feedback works everywhere.
- `prefers-reduced-motion: reduce` gets instant or fade-only changes.
- If a script fails to load, content is shown statically rather than left hidden.

Spring presets and easing live in `src/features/env.ts`.

## Dragons

The dragons are hand-built inline SVG (`src/render/dragons.ts`, styles in
`src/styles/dragons.css`). Every one is `aria-hidden` and ignores clicks.

- **Perched dragon:** `perchedDragon(corner, id)` sits on a card's top corner with its
  claws over the edge and its tail down the side. Project cards alternate left and right,
  and one sits on the contact form. Its head follows the mouse within reach, and it blinks
  when you hover the card. On touch, a tap makes it hop and flap. Each dragon stretches its
  wing once the first time it scrolls into view. Add one to any element by giving that
  element `data-perch` and putting `perchedDragon(...)` inside it.
- Moving parts read CSS custom properties (`--head`, `--blink`, `--hop`, `--wing`,
  `--tail`). Script only sets numbers; CSS springs do the easing.

## The hoard coin

A 3D emerald coin (`coin()` in `src/render/sections.ts`, `src/styles/coin.css`) appears
in two places.

**Page loader** (`renderLoader()`, `src/styles/loader.css`, `src/features/loader.ts`).
While the page loads, the dragon medallion from the header, struck as a coin, spins on
its edge over the page background. It uses the header logo's image files. It plays once per
visit: the first page of a browser session shows it, and later pages skip it. It lifts as soon as
the window has loaded, after at least one full turn (0.7s), and never stays longer than 1.8s. It
never takes clicks, the hero entrance runs underneath it, and it only exists with JavaScript on.
If the script never runs, CSS clears it after 4s.
Under reduced motion the coin rests face up and gently fades in and out instead of
spinning. On the dev server the page stays hidden until its styles have loaded
(`devUnstyledFlashPlugin` in `plugins/site.ts`), so the unstyled page never flashes.

**Back to top** (`renderToTop()`, `src/styles/to-top.css`, `src/features/to-top.ts`). It
appears once most of the hero has scrolled away. As you read, the coin turns over three
times in 3D and a thin ring fills around it. At the end of the page it lands face up and
glows. Hovering flicks it over once more. The coin only moves when the page scrolls or
you hover it. Under reduced motion it stays face up and only the ring tracks. Without
JavaScript it is a plain link to `#top`.

## Elevation layer

`src/styles/elevation.css` holds the finish:

- One depth system (`--depth-1…3`: inner top highlight plus layered shadows).
- Elements with `data-spot` get a pointer-following wash and lit rim.
- A circuit-trace motif runs through the hero backdrop (revealed around the pointer), the
  card art and the section seams.
- The credibility bar floats over the hero's edge.
- The primary button has a one-pass sheen.

## Project structure

```
index.html                 Shell every page is built from: theme bootstrap, visit counter, placeholders
vite.config.ts             Vite + Vitest config
plugins/site.ts            Pre-renders every page from profile.ts; emits 404.html, robots, sitemap;
                           font preload
src/
  content/profile.ts       ← edit this
  content/types.ts         Content model + todo() helper
  content/load.ts          Validation and TODO collection
  content/figures.ts       Measured Veldrune figures (veldrune-figures.json) and their rounding
  render/                  HTML templates: home sections, case study, résumé, 404, SEO/JSON-LD
  lib/                     Pure utilities: escaping, contact/mailto, clipboard, motion math,
                           theme, vitals ratings
  features/                Browser behaviour: nav, theme, reveal, tilt, typing, dialogs, viewer,
                           form, copy, loader, pipeline, board, vitals
  styles/tokens.css        All design tokens (color, type, space, radius, shadow, motion, z-index)
  styles/*.css             Base, components, sections, and one file per page type
  main.ts                  Wires the features up
e2e/                       Playwright end-to-end tests
scripts/                   Résumé PDF, Veldrune figures, link preview, brand assets, visual QA
brand/                     Source logo artwork (not deployed)
public/                    Static files copied as-is (favicon, logo sizes, link preview, screenshots)
```

## Deploying

The output in `dist/` is fully static. Any static host works if its build can install
Playwright's Chromium (the build prints the résumé PDF with it) and it serves `404.html` for
missing pages.

### GitHub Pages

The [The-Dragon-s-Hoard/TheDragonsHoard](https://github.com/The-Dragon-s-Hoard/TheDragonsHoard)
repository publishes to GitHub Pages under the custom domain **https://thedragonshoard.dev**
(set in **Settings → Pages → Custom domain**). Vite's `base` is taken from the path in
`site.url` (`src/content/profile.ts`): `/` for the custom domain. Without a custom domain the
site would live at `https://the-dragon-s-hoard.github.io/TheDragonsHoard/`; set `site.url` to
that and the base, asset URLs, preview server and tests all follow.

`.github/workflows/deploy.yml` runs on every push to `main`: the formatting check, lint, unit
tests, the build, the visual check and the end-to-end tests, in that order, against one preview
server of the finished build. Only if every one passes does it publish `dist` to Pages; a failure
leaves the live site as it was and keeps the screenshots and traces as a `test-results` artifact
for a week. It can also be started by hand from the **Actions** tab.

Pull requests to `main` run the same checks but never publish. Dependabot
(`.github/dependabot.yml`) opens them every Monday: npm minor and patch updates grouped in one,
GitHub Actions updates in another, and each major npm version on its own. Merge one once its
checks are green; the push to `main` then checks and deploys it as usual.

One-time setup: in the repository, go to **Settings → Pages → Source: GitHub Actions**.

Deploying with GitHub Actions uses the custom domain from the Pages settings, so no
`public/CNAME` file is needed. On a domain root, `robots.txt` and `sitemap.xml` are served
where search engines look for them. Tick **Enforce HTTPS** in the Pages settings once the
certificate is active.

## WebStorm

- **Run configurations:** open `package.json` and click the ▶ gutter icon next to a script
  (`dev`, `test`, …), then choose **Save as run configuration**. `.idea/` and `.run/` are
  git-ignored, so these stay on your machine and are not shared through the repository.
- **Settings → Languages & Frameworks → TypeScript:** use the project's `node_modules/typescript`.
- **Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint:** _Automatic
  ESLint configuration_. Tick **Run eslint --fix on save** if you like.
- **Settings → Languages & Frameworks → JavaScript → Prettier:** _Automatic Prettier
  configuration_, and tick **Run on save**.
- `.editorconfig` is picked up automatically.
- Vitest and Playwright tests get gutter ▶ icons once their plugins are enabled (both are bundled
  with WebStorm).

## Measuring real visitors

The site reports bucketised Web Vitals to the same cookie-free GoatCounter it already uses for
visit counts (`src/features/vitals.ts`, thresholds in `src/lib/vitals.ts`). When a visitor leaves
the page, buffered PerformanceObservers report LCP, CLS and INP as fixed event paths, for example
`perf/lcp/good`, `perf/cls/good` and `perf/inp/good` (or `needs-improvement` / `poor`). No
identifiers and no raw timings are sent, GoatCounter ignores localhost, and nothing is sent when
its script is blocked or has not loaded. Remove the `initVitals()` call in `src/main.ts` to stop
sending them.

## Quality guarantees and how they are checked

| Guarantee                                       | Checked by                                       |
| ----------------------------------------------- | ------------------------------------------------ |
| WCAG 2.2 AA contrast in both themes             | `src/styles/contrast.test.ts` (reads tokens.css) |
| One `h1`, landmarks, heading order, labels      | `src/render/render.test.ts`                      |
| No TODO text in production                      | unit + e2e tests                                 |
| Keyboard menu, dialog focus, theme, mailto      | `e2e/smoke.spec.ts`                              |
| Zero axe-core WCAG 2.2 A/AA issues, both themes | `e2e/accessibility.spec.ts`                      |
| No horizontal scroll, 44px targets, CLS, LCP    | `npm run qa:visual`                              |
| Reduced motion honoured                         | CSS media query + e2e test                       |
| Focus rings visible in Windows High Contrast    | `src/styles/forced-colors.css`                   |
| Résumé page loads and its PDF downloads         | `e2e/smoke.spec.ts`                              |
| Case-study page, screenshots and viewer         | `e2e/smoke.spec.ts`                              |
| 404 page leads back into the site               | unit + e2e tests                                 |
| Every page carries the visit counter            | `e2e/smoke.spec.ts`                              |
| Web Vitals events are reported on page leave    | unit + e2e tests                                 |
| All of the above pass before any deploy         | `.github/workflows/deploy.yml`                   |
