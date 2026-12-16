import { html, raw, type SafeHtml } from '../lib/html.ts';
import type { Profile } from '../content/types.ts';

export function canonicalUrl(p: Profile): string {
  return `${p.site.url}/`;
}

/**
 * Absolute URL for a site path. Paths are relative to `site.url`, which may include a
 * sub-path (a GitHub Pages project site), so a leading slash does not reset to the domain.
 */
export function absoluteUrl(p: Profile, path: string): string {
  return new URL(path.replace(/^\/+/, ''), `${p.site.url}/`).toString();
}

/** Vite `base` for a site URL: its path with a trailing slash ("/" at a domain root). */
export function basePath(siteUrl: string): string {
  const path = new URL(siteUrl).pathname.replace(/\/+$/, '');
  return `${path}/`;
}

/** schema.org `Person` for search engines. */
export function personJsonLd(p: Profile): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.person.name,
    jobTitle: p.person.title,
    url: canonicalUrl(p),
    email: `mailto:${p.person.email}`,
    image: absoluteUrl(p, p.site.ogImage),
    address: {
      '@type': 'PostalAddress',
      addressLocality: p.person.location.split(',')[0]?.trim(),
      addressRegion: p.person.location.split(',')[1]?.trim(),
      addressCountry: 'US',
    },
    sameAs: [p.person.links.github, p.person.links.linkedin],
    knowsAbout: p.focusAreas,
  };
}

/** Serialize JSON for an inline <script> without allowing `</script>` breakouts. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/[\u2028\u2029]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16)}`);
}

export function renderHead(p: Profile): SafeHtml {
  const { site } = p;
  const url = canonicalUrl(p);
  const image = absoluteUrl(p, site.ogImage);
  return html`
    <title>${site.title}</title>
    <meta name="description" content="${site.description}" />
    <meta name="author" content="${p.person.name}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#0a0e0c" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="#f4f6f2" media="(prefers-color-scheme: light)" />

    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="${p.person.name}" />
    <meta property="og:title" content="${site.title}" />
    <meta property="og:description" content="${site.description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${site.locale}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${site.ogImageAlt}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${site.title}" />
    <meta name="twitter:description" content="${site.description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${site.ogImageAlt}" />

    <script type="application/ld+json">
      ${raw(safeJson(personJsonLd(p)))}
    </script>
  `;
}

export function renderRobots(p: Profile): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(p, '/sitemap.xml')}\n`;
}

export function renderSitemap(p: Profile, lastmod: Date): string {
  const date = lastmod.toISOString().slice(0, 10);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${canonicalUrl(p)}</loc>`,
    `    <lastmod>${date}</lastmod>`,
    '    <changefreq>monthly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n');
}
