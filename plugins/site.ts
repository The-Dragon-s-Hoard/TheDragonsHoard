import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { profile } from '../src/content/profile.ts';
import { loadProfile } from '../src/content/load.ts';
import type { Profile, Project } from '../src/content/types.ts';
import { caseStudyProjects, renderCaseStudyBody } from '../src/render/case-study.ts';
import type { RenderOptions } from '../src/render/options.ts';
import { renderBody } from '../src/render/sections.ts';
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

/** The case-study project a request path is for, e.g. "/work/veldrune/", if any. */
function projectForPath(content: Profile, path: string | undefined): Project | undefined {
  const id = /^\/work\/([a-z0-9-]+)\/?(?:index\.html)?(?:[?#].*)?$/.exec(
    (path ?? '').slice(SITE_BASE.length - 1),
  )?.[1];
  return caseStudyProjects(content).find((project) => project.id === id);
}

function renderPage(content: Profile, project: Project | undefined, opts: RenderOptions) {
  return project
    ? {
        head: renderCaseStudyHead(content, project).value,
        body: renderCaseStudyBody(content, project, opts).value,
      }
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
 * Projects with a `caseStudy` also get their own page at /work/<id>/index.html. The build
 * makes it from the finished index.html (same styles, script and preloads) with the
 * head and body swapped; the dev server renders it when that path is requested.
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
      outDir = join(config.root, config.build.outDir);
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
          isBuild ? undefined : projectForPath(content, ctx.originalUrl),
          opts,
        );
        return source
          .replace('<!--site:head-->', MARK.head[0] + page.head + MARK.head[1])
          .replace('<!--site:body-->', MARK.body[0] + page.body + MARK.body[1]);
      },
    },
    // After the home page is written, make each case-study page from it.
    writeBundle() {
      const showTodos = process.env.SHOW_TODOS === '1';
      const opts = { showTodos, year: new Date().getFullYear() };
      const home = readFileSync(join(outDir, 'index.html'), 'utf8');
      for (const project of caseStudyProjects(content)) {
        const page = renderPage(content, project, opts);
        const dir = join(outDir, 'work', project.id);
        mkdirSync(dir, { recursive: true });
        writeFileSync(
          join(dir, 'index.html'),
          replaceMarked(replaceMarked(home, 'head', page.head), 'body', page.body),
        );
      }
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
