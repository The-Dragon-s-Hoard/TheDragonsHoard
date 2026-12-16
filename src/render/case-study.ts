import { html, type SafeHtml } from '../lib/html.ts';
import type { Profile, Project } from '../content/types.ts';
import { icons } from './icons.ts';
import { maybe, present, type RenderOptions } from './options.ts';
import {
  external,
  linkAttrs,
  projectGallery,
  projectViewer,
  renderFooter,
  renderHeader,
  renderToTop,
  srcsetOf,
  stackChips,
  statusBadge,
} from './sections.ts';

/** The home page, from a case-study page. Header and footer links lead back to its sections. */
const HOME = '/';

/** Projects that have their own case-study page. */
export function caseStudyProjects(p: Profile): Project[] {
  return p.work.projects.filter((project) => project.caseStudy);
}

function figuresStrip(project: Project): SafeHtml | '' {
  const figures = project.caseStudy?.figures ?? [];
  if (figures.length === 0) return '';
  // The same markup as the home page's credibility strip, so the figures count up the same way.
  return html`<section class="cred cs-figures" aria-labelledby="cs-figures-title">
    <div class="container cred__bar" data-spot>
      <h2 class="sr-only" id="cs-figures-title">${project.title} by the numbers</h2>
      <dl class="cred__list">
        ${figures.map(
          (stat) =>
            html`<div class="cred__item reveal">
              <dt>${stat.label}</dt>
              <dd>
                <span
                  class="cred__value${stat.atLeast ? ' cred__value--plus' : ''}"
                  data-count="${stat.value}"
                  style="--digits: ${String(stat.value).length}"
                  aria-hidden="true"
                  >${stat.value}</span
                ><span class="sr-only">${stat.atLeast ? `${stat.value}+` : stat.value}</span>
              </dd>
            </div>`,
        )}
      </dl>
    </div>
  </section>`;
}

function visitLink(project: Project, variant: 'primary' | 'secondary'): SafeHtml | '' {
  const link = project.link;
  if (!link) return '';
  return html`<a class="btn btn--${variant}" href="${link.href}" ${linkAttrs(link.href)}>
    ${link.label} ${icons.arrowUpRight}
    ${external(link.href) ? html`<span class="sr-only">(opens in a new tab)</span>` : ''}
  </a>`;
}

/**
 * A project's own page (/work/<id>/): what it is, the figures behind it, the problem,
 * approach and outcome, and its screenshots. It shares the home page's header, footer,
 * styles and script, but not the loader: it is a page people arrive at from a link.
 */
export function renderCaseStudyBody(p: Profile, project: Project, opts: RenderOptions): SafeHtml {
  const story = (
    [
      ['problem', 'Problem', project.problem],
      ['approach', 'Approach', project.approach],
      ['outcome', 'Outcome', project.outcome],
    ] as const
  ).filter(([, , value]) => present(value, opts));
  const img = project.image;
  const hasScreens = (project.gallery?.length ?? 0) > 0;

  return html`
    ${renderHeader(p, HOME)}
    <main id="main" tabindex="-1" class="cs">
      <section class="cs-hero" id="top" aria-labelledby="cs-title">
        <div class="circuit-field" aria-hidden="true"></div>
        <div class="container cs-hero__inner">
          <nav class="cs-crumbs" aria-label="Breadcrumb">
            <ol role="list">
              <li><a href="${HOME}">Home</a></li>
              <li><a href="${HOME}#work">Work</a></li>
              <li><span aria-current="page">${project.title}</span></li>
            </ol>
          </nav>
          <p class="cs-hero__eyebrow">${statusBadge(project.status)} <span>Case study</span></p>
          <h1 class="cs-hero__title" id="cs-title">${project.title}</h1>
          <p class="cs-hero__summary">${project.summary}</p>
          <div class="cs-hero__actions">
            ${visitLink(project, 'primary')}
            ${
              hasScreens
                ? html`<a class="btn btn--secondary" href="#screens">See the screens</a>`
                : ''
            }
          </div>
          ${
            present(project.role, opts) || present(project.stack, opts)
              ? html`<dl class="cs-meta">
                  ${
                    present(project.role, opts)
                      ? html`<div>
                          <dt>Role</dt>
                          <dd>${maybe(project.role, opts, (r) => html`${r}`)}</dd>
                        </div>`
                      : ''
                  }
                  ${
                    present(project.stack, opts)
                      ? html`<div>
                          <dt>Stack</dt>
                          <dd>${stackChips(project, opts)}</dd>
                        </div>`
                      : ''
                  }
                </dl>`
              : ''
          }
        </div>
        ${
          img
            ? html`<div class="container">
                <figure class="cs-hero__shot">
                  <img
                    src="${img.src}"
                    srcset="${srcsetOf(img)}"
                    sizes="(min-width: 1440px) 1280px, 92vw"
                    width="${img.width}"
                    height="${img.height}"
                    alt="${img.alt}"
                    fetchpriority="high"
                    decoding="async"
                  />
                </figure>
              </div>`
            : ''
        }
      </section>

      ${figuresStrip(project)}

      <section class="section cs-story" aria-label="The story">
        <div class="circuit-field" aria-hidden="true"></div>
        <div class="container cs-story__inner">
          ${story.map(
            ([id, label, value]) =>
              html`<article class="cs-part reveal" id="${id}" aria-labelledby="${id}-title">
                <h2 class="cs-part__title" id="${id}-title">${label}</h2>
                ${maybe(
                  value,
                  opts,
                  (text) => html`<p>${text}</p>`,
                  (m) => html`<p>${m}</p>`,
                )}
              </article>`,
          )}
        </div>
      </section>

      ${
        hasScreens
          ? html`<section
              class="section section--alt cs-screens"
              id="screens"
              aria-labelledby="screens-title"
              tabindex="-1"
            >
              <div class="circuit-field" aria-hidden="true"></div>
              <div class="container cs-screens__inner">
                <header class="section__head reveal">
                  <h2 class="section__title" id="screens-title">Screens</h2>
                  <p class="section__intro">
                    Captured from ${project.title}’s sample-data mode, so no real household’s
                    data appears. Select a screen to see it full size.
                  </p>
                </header>
                ${projectGallery(project, 'page')}
              </div>
            </section>`
          : ''
      }

      <nav class="container cs-next" aria-label="More">
        <a class="text-link cs-next__back" href="${HOME}#work">
          ${icons.arrowRight} Back to all work
        </a>
        ${visitLink(project, 'secondary')}
      </nav>
      ${renderToTop()}
    </main>
    ${projectViewer(project)} ${renderFooter(p, opts, HOME)}
  `;
}
