import type { Plugin, ResolvedConfig } from 'vite';
import { profile } from '../src/content/profile.ts';
import { loadProfile } from '../src/content/load.ts';
import { renderBody } from '../src/render/sections.ts';
import { basePath, renderHead, renderRobots, renderSitemap } from '../src/render/seo.ts';

/** Public path the site is served from, taken from `site.url` (e.g. "/TheDragonsHoard/"). */
export const SITE_BASE = basePath(profile.site.url);

/**
 * Pre-renders the page from `src/content/profile.ts` into index.html,
 * and emits robots.txt and sitemap.xml at build time.
 *
 * Dev server: TODO placeholders are shown. Build: they are hidden
 * (set SHOW_TODOS=1 to show them in a build, e.g. for a review deploy).
 */
export function sitePlugin(): Plugin {
  let isBuild = false;
  let logger: ResolvedConfig['logger'] | undefined;
  const { profile: content, todos } = loadProfile(profile);

  return {
    name: 'site-prerender',
    configResolved(config) {
      isBuild = config.command === 'build';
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
      handler(source) {
        const showTodos = !isBuild || process.env.SHOW_TODOS === '1';
        const opts = { showTodos, year: new Date().getFullYear() };
        return source
          .replace('<!--site:head-->', renderHead(content).value)
          .replace('<!--site:body-->', renderBody(content, opts).value);
      },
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
