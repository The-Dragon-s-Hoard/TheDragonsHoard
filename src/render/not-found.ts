import { html, type SafeHtml } from '../lib/html.ts';
import type { Profile } from '../content/types.ts';
import { caseStudyProjects } from './case-study.ts';
import { icons } from './icons.ts';
import type { RenderOptions } from './options.ts';
import { RESUME_PATH } from './resume.ts';
import { caseStudyPath, renderFooter, renderHeader, renderToTop } from './sections.ts';

/**
 * The page GitHub Pages serves, with a 404 status, for any address the site does not have
 * (plugins/site.ts writes it as 404.html). It can be served at any depth, so every link
 * and asset it uses is root-relative.
 */
export const NOT_FOUND_FILE = '404.html';

const HOME = '/';

interface Route {
  href: string;
  title: string;
  note: string;
}

/** Where a lost visitor most likely meant to go: the pages the site actually has. */
export function notFoundRoutes(p: Profile): Route[] {
  return [
    { href: HOME, title: 'Home', note: 'Who I am, what I build, and how I work.' },
    ...caseStudyProjects(p).map((project) => ({
      href: caseStudyPath(project),
      title: `${project.title} case study`,
      note: project.summary,
    })),
    { href: RESUME_PATH, title: 'Résumé', note: 'Skills, projects and education, with a PDF.' },
    { href: `${HOME}#contact`, title: 'Contact', note: 'Send a message or find the email.' },
  ];
}

/** A trace that runs in, ends at a pad, and never reaches the pad across the gap. */
const brokenTrace = html`<svg
  class="nf-trace"
  viewBox="0 0 320 40"
  aria-hidden="true"
  focusable="false"
>
  <path class="nf-trace__line" d="M0 20H120l12-12h36" />
  <circle class="nf-trace__pad" cx="174" cy="8" r="6" />
  <circle class="nf-trace__open" cx="226" cy="8" r="6" />
  <path class="nf-trace__dead" d="M232 8h36l12 12h40" />
</svg>`;

export function renderNotFoundBody(p: Profile, opts: RenderOptions): SafeHtml {
  return html`
    ${renderHeader(p, HOME)}
    <main id="main" tabindex="-1" class="nf-page">
      <section class="cs-hero nf-hero" id="top" aria-labelledby="nf-title">
        <div class="circuit-field" aria-hidden="true"></div>
        <div class="container cs-hero__inner">
          ${brokenTrace}
          <p class="cs-hero__eyebrow"><span>Error 404</span></p>
          <h1 class="cs-hero__title" id="nf-title">Page not found</h1>
          <p class="cs-hero__summary">
            Nothing is connected at this address. The link may be mistyped, or the page may
            have moved. One of these should get you where you meant to go.
          </p>
          <nav class="nf-routes" aria-label="Pages on this site">
            <ul role="list">
              ${notFoundRoutes(p).map(
                (route) => html`<li>
                  <a class="nf-route" href="${route.href}">
                    <span class="nf-route__title">${route.title} ${icons.arrowRight}</span>
                    <span class="nf-route__note">${route.note}</span>
                  </a>
                </li>`,
              )}
            </ul>
          </nav>
        </div>
      </section>
      ${renderToTop()}
    </main>
    ${renderFooter(p, opts, HOME)}
  `;
}

/** Kept out of search results, and no canonical: it stands for every missing address. */
export function renderNotFoundHead(p: Profile): SafeHtml {
  return html`
    <title>Page not found · ${p.person.name}</title>
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#0a0e0c" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="#f4f6f2" media="(prefers-color-scheme: light)" />
  `;
}
