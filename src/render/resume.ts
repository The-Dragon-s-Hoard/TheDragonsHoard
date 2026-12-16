import { html, raw, type SafeHtml } from '../lib/html.ts';
import { isTodo, type Profile, type Project } from '../content/types.ts';
import { icons } from './icons.ts';
import { maybe, present, type RenderOptions } from './options.ts';
import { caseStudyPath, renderFooter, renderHeader, renderToTop } from './sections.ts';
import { absoluteUrl, canonicalUrl, personJsonLd, safeJson } from './seo.ts';

/** Where the résumé page and its PDF are served (plugins/site.ts, scripts/resume-pdf.ts). */
export const RESUME_PATH = '/resume/';
export const RESUME_PDF_PATH = '/resume.pdf';

const HOME = '/';

/** "github.com/The-Dragon-s-Hoard": a link's own address, readable on paper. */
function bare(href: string): string {
  return href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

/** Projects that have résumé bullets, in the order the Work section lists them. */
export function resumeProjects(p: Profile): Project[] {
  return p.work.projects.filter((project) => (project.highlights?.length ?? 0) > 0);
}

function contactLine(p: Profile): SafeHtml {
  const { person } = p;
  const items: SafeHtml[] = [
    html`<li>${person.location}</li>`,
    html`<li><a href="mailto:${person.email}">${person.email}</a></li>`,
    html`<li><a href="${canonicalUrl(p)}">${bare(p.site.url)}</a></li>`,
    html`<li><a href="${person.links.github}">${bare(person.links.github)}</a></li>`,
    html`<li><a href="${person.links.linkedin}">${bare(person.links.linkedin)}</a></li>`,
  ];
  return html`<ul class="resume__contact" role="list">
    ${items}
  </ul>`;
}

function projectEntry(project: Project, opts: RenderOptions): SafeHtml {
  const stack = project.stack;
  return html`<article class="resume__entry" aria-labelledby="resume-${project.id}">
    <header class="resume__entry-head">
      <h3 id="resume-${project.id}">
        ${project.title}
        ${
          project.link
            ? html`<a class="resume__entry-link" href="${project.link.href}"
                >${bare(project.link.href)}</a
              >`
            : ''
        }
      </h3>
      ${project.period ? html`<p class="resume__period">${project.period}</p>` : ''}
    </header>
    ${maybe(project.role, opts, (role) => html`<p class="resume__role">${role}</p>`)}
    <ul class="resume__bullets">
      ${(project.highlights ?? []).map((h) => html`<li>${h}</li>`)}
    </ul>
    ${
      present(stack, opts) && !isTodo(stack)
        ? html`<p class="resume__stack"><span>Stack:</span> ${stack.join(' · ')}</p>`
        : ''
    }
    ${
      project.caseStudy
        ? html`<p class="resume__more">
            <a href="${caseStudyPath(project)}">Read the full case study</a>
          </p>`
        : ''
    }
  </article>`;
}

/**
 * The résumé (/resume/): the same facts as the rest of the site, laid out as one document.
 * On screen it is a sheet on the circuit board with a download button; printed (and so in
 * the PDF, scripts/resume-pdf.ts) it is plain black on white, letter size.
 */
export function renderResumeBody(p: Profile, opts: RenderOptions): SafeHtml {
  const { person, credibility: c } = p;
  return html`
    ${renderHeader(p, HOME)}
    <main id="main" tabindex="-1" class="resume-page">
      <section class="cs-hero resume-hero" id="top" aria-label="Résumé">
        <div class="circuit-field" aria-hidden="true"></div>
        <div class="container cs-hero__inner">
          <nav class="cs-crumbs" aria-label="Breadcrumb">
            <ol role="list">
              <li><a href="${HOME}">Home</a></li>
              <li><span aria-current="page">Résumé</span></li>
            </ol>
          </nav>
          <div class="cs-hero__actions resume-hero__actions">
            <a class="btn btn--primary" href="${RESUME_PDF_PATH}" download="${p.resume.pdfName}">
              ${icons.file} Download PDF
            </a>
            <a class="btn btn--secondary" href="${HOME}#contact">Get in touch</a>
          </div>
        </div>
      </section>

      <div class="container">
        <article class="resume" aria-labelledby="resume-title">
          <header class="resume__head">
            <h1 class="resume__name" id="resume-title">${person.name}</h1>
            <p class="resume__title">${person.title} · Full-stack</p>
            ${contactLine(p)}
          </header>

          <section class="resume__section" aria-labelledby="resume-summary">
            <h2 id="resume-summary">Summary</h2>
            <p>${p.resume.summary}</p>
          </section>

          ${
            present(c.coreTechnologies, opts) && !isTodo(c.coreTechnologies)
              ? html`<section class="resume__section" aria-labelledby="resume-skills">
                  <h2 id="resume-skills">Skills</h2>
                  <dl class="resume__skills">
                    <div>
                      <dt>Technologies</dt>
                      <dd>${c.coreTechnologies.join(' · ')}</dd>
                    </div>
                    <div>
                      <dt>Focus</dt>
                      <dd>${p.focusAreas.join(' · ')}</dd>
                    </div>
                  </dl>
                </section>`
              : ''
          }

          <section class="resume__section" aria-labelledby="resume-projects">
            <h2 id="resume-projects">Projects</h2>
            ${resumeProjects(p).map((project) => projectEntry(project, opts))}
          </section>

          ${
            present(c.education, opts)
              ? html`<section class="resume__section" aria-labelledby="resume-education">
                  <h2 id="resume-education">Education</h2>
                  ${maybe(c.education, opts, (e) => html`<p>${e}</p>`)}
                </section>`
              : ''
          }
        </article>
      </div>
      ${renderToTop()}
    </main>
    ${renderFooter(p, opts, HOME)}
  `;
}

export function renderResumeHead(p: Profile): SafeHtml {
  const { site, person } = p;
  const url = absoluteUrl(p, RESUME_PATH);
  const title = `Résumé · ${person.name}`;
  const description = `Résumé of ${person.name}, ${person.title.toLowerCase()} in ${person.location}: skills, projects, and education.`;
  const image = absoluteUrl(p, site.ogImage);
  return html`
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="author" content="${person.name}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" type="application/pdf" href="${absoluteUrl(p, RESUME_PDF_PATH)}" />
    <meta name="theme-color" content="#0a0e0c" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="#f4f6f2" media="(prefers-color-scheme: light)" />

    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="${person.name}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${site.locale}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${site.ogImageAlt}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${site.ogImageAlt}" />

    <script type="application/ld+json">
      ${raw(safeJson(personJsonLd(p)))}
    </script>
  `;
}
