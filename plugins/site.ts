import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { profile } from '../src/content/profile.ts';
import { loadProfile } from '../src/content/load.ts';
import type { Profile } from '../src/content/types.ts';
import { caseStudyProjects, renderCaseStudyBody } from '../src/render/case-study.ts';
import type { RenderOptions } from '../src/render/options.ts';
import { RESUME_PATH, renderResumeBody, renderResumeHead } from '../src/render/resume.ts';
import { NOT_FOUND_FILE, renderNotFoundBody, renderNotFoundHead } from '../src/render/not-found.ts';
import { caseStudyPath, renderBody } from '../src/render/sections.ts';
import {
  basePath,
  renderCaseStudyHead,
  renderHead,
  renderRobots,
  renderSitemap,
} from '../src/render/seo.ts';

/** Public path the site is served from, taken from `site.url` (e.g. "/TheDragonsHoard/"). */
export const SITE_BASE = basePath(profile.site.url);

/** Comments around the rendered head and body, so a built page can be re-rendered as another. */
const MARK = {
  head: ['<!--page:head-->', '<!--/page:head-->'],
  body: ['<!--page:body-->', '<!--/page:body-->'],
} as const;

interface Page {
  /** Served path, e.g. "/work/veldrune/". */
  path: string;
  render: (opts: RenderOptions) => { head: string; body: string };
}

/** The page for any address the site does not have (GitHub Pages serves 404.html). */
function notFoundPage(content: Profile): Page {
  return {
    path: `/${NOT_FOUND_FILE}`,
    render: (opts) => ({
      head: renderNotFoundHead(content).value,
      body: renderNotFoundBody(content, opts).value,
    }),
  };
}

/** Every page besides the home page: each case study, and the résumé. */
function extraPages(content: Profile): Page[] {
  return [
    ...caseStudyProjects(content).map((project) => ({
      path: caseStudyPath(project),
      render: (opts: RenderOptions) => ({
        head: renderCaseStudyHead(content, project).value,
        body: renderCaseStudyBody(content, project, opts).value,
      }),
    })),
    {
      path: RESUME_PATH,
      render: (opts: RenderOptions) => ({
        head: renderResumeHead(content).value,
        body: renderResumeBody(content, opts).value,
      }),
    },
  ];
}

/**
 * Dev server: the page a request path is for ("/work/veldrune", "/resume/index.html").
 * The home page is undefined; any other path the site does not have gets the 404 page.
 */
function pageForPath(content: Profile, url: string | undefined): Page | undefined {
  const path = `/${(url ?? '').slice(SITE_BASE.length).split(/[?#]/)[0] ?? ''}`
    .replace(/index\.html$/, '')
    .replace(/\/?$/, '/');
  if (path === '/') return undefined;
  return extraPages(content).find((page) => page.path === path) ?? notFoundPage(content);
}

function renderPage(content: Profile, page: Page | undefined, opts: RenderOptions) {
  return page
    ? page.render(opts)
    : { head: renderHead(content).value, body: renderBody(content, opts).value };
}

/** Swap the marked head and body of a page for another's. */
function replaceMarked(source: string, part: 'head' | 'body', markup: string): string {
  const [open, close] = MARK[part];
  const start = source.indexOf(open);
  const end = source.indexOf(close);
  if (start < 0 || end < start) throw new Error(`[site] index.html lost its ${part} markers`);
  return source.slice(0, start + open.length) + markup + source.slice(end);
}

/**
 * Pre-renders the page from `src/content/profile.ts` into index.html,
 * and emits robots.txt and sitemap.xml at build time.
 *
 * Each case study (/work/<id>/), the résumé (/resume/) and the 404 page get pages of their own. The build
 * makes them from the finished index.html (same styles, script and preloads) with the
 * head and body swapped; the dev server renders one when its path is requested.
 *
 * Dev server: TODO placeholders are shown. Build: they are hidden
 * (set SHOW_TODOS=1 to show them in a build, e.g. for a review deploy).
 */
export function sitePlugin(): Plugin {
  let isBuild = false;
  let outDir = 'dist';
  let logger: ResolvedConfig['logger'] | undefined;
  const { profile: content, todos } = loadProfile(profile);

  return {
    name: 'site-prerender',
    configResolved(config) {
      isBuild = config.command === 'build';
      outDir = resolve(config.root, config.build.outDir);
      logger = config.logger;
    },
    // Runs for `dev` and `build` (not `preview`): list what is still a placeholder.
    buildStart() {
      if (todos.length === 0 || process.env.VITEST) return;
      const list = todos.map((t) => `  • ${t.path} — ${t.note}`).join('\n');
      logger?.warn(
        `\n[site] ${todos.length} TODO placeholder(s) in src/content/profile.ts` +
          `${isBuild ? ' (hidden in this build)' : ''}:\n${list}\n`,
      );
    },
    transformIndexHtml: {
      order: 'pre',
      handler(source, ctx) {
        const showTodos = !isBuild || process.env.SHOW_TODOS === '1';
        const opts = { showTodos, year: new Date().getFullYear() };
        // Dev server: unknown paths fall back to index.html, so render the page they name.
        const page = renderPage(
          content,
          isBuild ? undefined : pageForPath(content, ctx.originalUrl),
          opts,
        );
        return source
          .replace('<!--site:head-->', MARK.head[0] + page.head + MARK.head[1])
          .replace('<!--site:body-->', MARK.body[0] + page.body + MARK.body[1]);
      },
    },
    // After the home page is written, make every other page from it.
    writeBundle() {
      const showTodos = process.env.SHOW_TODOS === '1';
      const opts = { showTodos, year: new Date().getFullYear() };
      const home = readFileSync(join(outDir, 'index.html'), 'utf8');
      for (const extra of extraPages(content)) {
        const page = renderPage(content, extra, opts);
        const dir = join(outDir, ...extra.path.split('/').filter(Boolean));
        mkdirSync(dir, { recursive: true });
        writeFileSync(
          join(dir, 'index.html'),
          replaceMarked(replaceMarked(home, 'head', page.head), 'body', page.body),
        );
      }
      // Not a folder of its own: GitHub Pages looks for 404.html at the root.
      const notFound = renderPage(content, notFoundPage(content), opts);
      writeFileSync(
        join(outDir, NOT_FOUND_FILE),
        replaceMarked(replaceMarked(home, 'head', notFound.head), 'body', notFound.body),
      );
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: renderRobots(content) });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: renderSitemap(content, new Date()),
      });
    },
  };
}

/**
 * Dev server only: hide the page until its styles arrive. In development Vite injects CSS
 * from JavaScript, so without this the unstyled page (and the full-size logo) flashes on
 * every load, then colours and borders animate in from browser defaults. Transitions are
 * paused too; main.ts removes this style one frame after its stylesheets are in.
 * Builds link the stylesheet in the head, which already blocks rendering, so they skip it.
 */
export function devUnstyledFlashPlugin(): Plugin {
  return {
    name: 'dev-unstyled-flash',
    apply: 'serve',
    transformIndexHtml: () => [
      {
        tag: 'style',
        attrs: { 'data-dev-unstyled': '' },
        children: 'body{visibility:hidden}*,*::before,*::after{transition:none!important}',
        injectTo: 'head-prepend',
      },
    ],
  };
}

/** Build only: preload the Latin font files so the hero heading paints in its final face sooner. */
export function fontPreloadPlugin(): Plugin {
  let base = '/';
  return {
    name: 'font-preload',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const fonts = Object.keys(ctx.bundle ?? {}).filter((name) =>
          /latin-wght-normal-[\w-]+\.woff2$/.test(name),
        );
        return fonts.map((name) => ({
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: `${base}${name}`,
            as: 'font',
            type: 'font/woff2',
            crossorigin: '',
          },
          injectTo: 'head' as const,
        }));
      },
    },
  };
}
