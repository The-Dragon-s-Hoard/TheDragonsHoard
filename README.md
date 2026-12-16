# Philip R. McDavid-Hodder — personal developer site

A single-page portfolio built with **Vite + TypeScript + vanilla CSS**. No UI framework, no CSS
framework, no third-party scripts. The page is **pre-rendered at build time** from one content
file, so the HTML is crawlable, renders without JavaScript, and has no layout shift. About 10 KB of
JavaScript adds the interactions on top.

## Requirements

- Node.js **22.18+** (the repo is developed on Node 26; scripts in `scripts/` run TypeScript directly
  through Node's built-in type stripping)
- npm 10+

## Setup

```bash
npm install
npx playwright install chromium   # only needed for e2e tests, visual QA and brand asset generation
npm run dev                       # http://localhost:5173
```

## Scripts

| Script              | What it does                                                                     |
| ------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`       | Dev server with TODO markers visible. Restarts on content edits.                 |
| `npm run build`     | Type-checks, then builds to `dist/` (also emits `robots.txt`, `sitemap.xml`).    |
| `npm run preview`   | Serves `dist/` at http://localhost:4173.                                         |
| `npm run lint`      | ESLint with type-aware TypeScript rules.                                         |
| `npm run typecheck` | `tsc --noEmit` in strict mode.                                                   |
| `npm run test`      | Vitest unit tests (content loader, utilities, rendering, color contrast).        |
| `npm run test:e2e`  | Playwright smoke tests (desktop + mobile). Builds and serves automatically.      |
| `npm run qa:visual` | Checks overflow, touch targets, CLS and LCP at 6 widths; saves screenshots.      |
| `npm run brand`     | Regenerates logo sizes, `og-image.png` and `apple-touch-icon.png` from `brand/`. |
| `npm run format`    | Prettier, writes changes. `format:check` only reports.                           |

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
- **Project screenshots:** export two widths (for example 800 and 1600 px wide) into
  `public/work/`, then add an image to the project:

  ```ts
  image: {
    src: '/work/hcc-800.webp',
    srcset: { 800: '/work/hcc-800.webp', 1600: '/work/hcc-1600.webp' },
    alt: 'Household Command Center weekly overview on a phone',
    width: 800,
    height: 350,
  },
  ```

  The card renders it with `srcset`, `sizes`, explicit dimensions and `loading="lazy"`.

- **Résumé:** put the PDF at `public/resume.pdf` and set `person.links.resume: '/resume.pdf'`.
- **Domain:** set `site.url` (no trailing slash). It drives the canonical URL, Open Graph tags,
  JSON-LD and the sitemap. Then run `npm run brand` so the social image shows the right domain.

The content is validated on every dev start, build and test run. Typos such as a bad email, a
duplicate project id or a missing image `alt` stop the build with a clear message.

## Brand and logo

The visual identity comes from the dragon logo. The palette in `src/styles/tokens.css` uses its
circuit green on a green-black background (a deep forest green in the light theme).

- **Source artwork** lives in `brand/` (`logo.png`, `logo-1024.png`). It is **not** in `public/`,
  so the multi-megabyte originals are never deployed.
- `npm run brand` generates everything the site serves from `brand/logo.png`:
  `public/brand/dragon-{96,192,256,480,720,1040}.webp` (header and hero), `public/og-image.png` (social
  preview) and `public/apple-touch-icon.png`.
- `public/favicon.ico` is used as-is.
- The desktop hero panel is set by `hero.visual` in `profile.ts`: `'code'` (default, an
  `engineer.ts` card built from your real details) or `'logo'` (the dragon, large).
- The header shows the logo in a medallion whose centre sits on the header's bottom edge
  (geometry tokens `--header-h`, `--logo-gap`, `--logo-size` in `tokens.css`). The hero shows it large on screens 1024px and wider only;
  phones never download it, so it cannot slow the first screen.
- To change the logo, replace `brand/logo.png`, run `npm run brand`, and update `brand.logo.width`,
  `height` and `alt` in `profile.ts` if they changed.

## Motion

Animation uses [Motion](https://motion.dev), the framework-agnostic engine from the Framer Motion
team (Framer Motion itself is React-only; this site has no React).

| Effect                                    | Where                  | Loaded         |
| ----------------------------------------- | ---------------------- | -------------- |
| Hero entrance (staggered rise + de-blur)  | CSS `@keyframes`       | with the page  |
| Mobile menu stagger, case-study spring-in | `motion/mini` (WAAPI)  | initial script |
| Scroll reveals, 60ms stagger, once        | `features/reveal.ts`   | lazy chunk     |
| Spring scroll-progress bar                | `features/progress.ts` | lazy chunk     |
| Card tilt (≤4°), magnetic CTAs, press     | `features/pointer.ts`  | lazy chunk     |
| Medallion hover lift and press            | `features/pointer.ts`  | lazy chunk     |
| Hero panel parallax + pointer lean, count | `features/hero.ts`     | lazy chunk     |

Rules the code follows:

- The headline never waits on JavaScript; the full spring engine loads after first paint.
- Nothing loops on its own forever (WCAG 2.2.2). Movement follows scroll or the pointer.
- Pointer effects only run for a mouse or trackpad. Press feedback works everywhere.
- `prefers-reduced-motion: reduce` gets instant or fade-only changes.
- If a script fails to load, content is shown statically rather than left hidden.

Spring presets and easing live in `src/features/env.ts`.

## Project structure

```
index.html                 Shell: theme bootstrap script + render placeholders
vite.config.ts             Vite + Vitest config
plugins/site.ts            Pre-renders profile.ts into index.html; emits robots/sitemap; font preload
src/
  content/profile.ts       ← edit this
  content/types.ts         Content model + todo() helper
  content/load.ts          Validation and TODO collection
  render/                  HTML templates (sections, SEO/JSON-LD, icons)
  lib/                     Pure utilities: escaping, contact/mailto, motion math, theme
  features/                Browser behaviour: nav, theme, reveal, tilt, typing, dialogs, form, copy
  styles/tokens.css        All design tokens (color, type, space, radius, shadow, motion, z-index)
  styles/*.css             fonts, base, components, sections
  main.ts                  Wires the features up
e2e/                       Playwright smoke tests
scripts/                   Brand asset generator, visual QA
brand/                     Source logo artwork (not deployed)
public/                    Static files copied as-is (favicon, generated logo sizes, OG image)
```

## Deploying

The output in `dist/` is fully static. Build command `npm run build`, publish directory `dist`.

### Netlify

New site → import the repo → build command `npm run build`, publish directory `dist`.

### Vercel

Import the repo. Vercel detects Vite. Keep the defaults (`npm run build`, output `dist`).

### GitHub Pages

The default `site.url` assumes a **user site**: a repository named `TheDragonsHoard.github.io`,
served at `https://thedragonshoard.github.io`. Add `.github/workflows/deploy.yml`:

```yaml
name: Deploy
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - uses: actions/deploy-pages@v4
```

Then go to repo **Settings → Pages → Source: GitHub Actions**. For a project site
(`username.github.io/repo-name/`) instead, set `base: '/repo-name/'` in `vite.config.ts` and make
`site.url` match.

With a custom domain, add `public/CNAME` containing the domain and update `site.url`.

## WebStorm

- Shared run configurations for **dev** and **test** are in `.run/`. They appear in the run
  dropdown automatically. To add more, open `package.json` and click the ▶ gutter icon next to any
  script, then choose **Save as run configuration**.
- **Settings → Languages & Frameworks → TypeScript:** use the project's `node_modules/typescript`.
- **Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint:** _Automatic
  ESLint configuration_. Tick **Run eslint --fix on save** if you like.
- **Settings → Languages & Frameworks → JavaScript → Prettier:** _Automatic Prettier
  configuration_, and tick **Run on save**.
- `.editorconfig` is picked up automatically.
- Vitest and Playwright tests get gutter ▶ icons once their plugins are enabled (both are bundled
  with WebStorm).

## Quality guarantees and how they are checked

| Guarantee                                    | Checked by                                       |
| -------------------------------------------- | ------------------------------------------------ |
| WCAG 2.2 AA contrast in both themes          | `src/styles/contrast.test.ts` (reads tokens.css) |
| One `h1`, landmarks, heading order, labels   | `src/render/render.test.ts`                      |
| No TODO text in production                   | unit + e2e tests                                 |
| Keyboard menu, dialog focus, theme, mailto   | `e2e/smoke.spec.ts`                              |
| No horizontal scroll, 44px targets, CLS, LCP | `npm run qa:visual`                              |
| Reduced motion honoured                      | CSS media query + e2e test                       |
