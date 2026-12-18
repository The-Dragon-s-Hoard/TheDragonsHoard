import { html, type SafeHtml } from '../lib/html.ts';
import {
  type Profile,
  type Project,
  type ProjectStatus,
  type ResponsiveImage,
  type Stat,
} from '../content/types.ts';
import { perchedDragon } from './dragons.ts';
import { EMBLEM_ORDER, emblem, STEP_EMBLEM_ORDER } from './emblems.ts';
import { icons } from './icons.ts';
import { maybe, present, type RenderOptions } from './options.ts';

export const NAV_ITEMS = [
  { id: 'work', label: 'Work' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'approach', label: 'Approach' },
  { id: 'contact', label: 'Contact' },
] as const;

const STATUS_LABEL: Record<ProjectStatus, string> = {
  shipped: 'Live',
  'in-progress': 'In progress',
  concept: 'Concept',
};

/**
 * Display width of the header logo. Its width and height attributes use this rather than
 * the artwork's full size, so before the stylesheet applies (Vite's dev server injects CSS
 * from JS) the logo shows small instead of filling the screen. CSS sets the final size.
 */
const MEDALLION_LOGO_PX = 96;

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** `srcset` string for the given widths of a responsive image (all widths when omitted). */
export function srcsetOf(img: ResponsiveImage, widths?: number[]): string {
  return Object.entries(img.srcset)
    .map(([w, src]) => [Number(w), src] as const)
    .filter(([w]) => !widths || widths.includes(w))
    .sort(([a], [b]) => a - b)
    .map(([w, src]) => `${src} ${w}w`)
    .join(', ');
}

export function srcFor(img: ResponsiveImage, width: number): string {
  return img.srcset[width] ?? img.src;
}

/** Where a project's case-study page is served (render/case-study.ts, plugins/site.ts). */
export const caseStudyPath = (project: Project): string => `/work/${project.id}/`;

export const external = (href: string) => /^https?:\/\//.test(href);

export function linkAttrs(href: string): SafeHtml {
  return external(href) ? html` target="_blank" rel="noopener noreferrer"` : html``;
}

function initials(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

// ─── Header ────────────────────────────────────────────────────────────────

/**
 * The site header. On the home page its links are in-page anchors; elsewhere `home` is the
 * home page's URL, so the same links lead back to its sections and the logo leads home.
 */
export function renderHeader(p: Profile, home = ''): SafeHtml {
  const a = p.availability;
  return html`
    <a class="skip-link" href="#main">Skip to content</a>
    <div class="scroll-progress" aria-hidden="true"><span class="scroll-progress__bar"></span
      ><span class="scroll-progress__spark"></span></div>
    <header class="site-header">
      <div class="container site-header__inner">
        <a
          class="brand"
          href="${home || '#top'}"
          aria-label="${p.person.name}, ${home ? 'home' : 'back to top'}"
        >
          <span class="brand__medallion">
            <img
              class="brand__logo"
              src="${srcFor(p.brand.logo, 192)}"
              srcset="${srcsetOf(p.brand.logo, [96, 192, 256])}"
              sizes="(min-width: 1024px) 108px, 84px"
              width="${MEDALLION_LOGO_PX}"
              height="${Math.round((MEDALLION_LOGO_PX * p.brand.logo.height) / p.brand.logo.width)}"
              alt=""
              fetchpriority="high"
            />
          </span>
        </a>

        <nav class="site-nav" aria-label="Primary">
          <button
            class="nav-toggle icon-btn"
            type="button"
            aria-expanded="false"
            aria-controls="primary-menu"
          >
            <span class="nav-toggle__open">${icons.menu}</span>
            <span class="nav-toggle__close">${icons.close}</span>
            <span class="sr-only">Menu</span>
          </button>
          <ul class="site-nav__list" id="primary-menu" role="list">
            ${NAV_ITEMS.map(
              (item) =>
                html`<li>
                  <a class="site-nav__link" href="${home}#${item.id}">${item.label}</a>
                </li>`,
            )}
          </ul>
          <span class="site-nav__rail" aria-hidden="true"
            ><span class="site-nav__trace"></span><span class="site-nav__node"></span
          ></span>
        </nav>

        <a
          class="status current-host ${a.open ? 'status--open' : 'status--closed'}"
          href="${home}#contact"
        >
          <span class="current-ring" aria-hidden="true"></span>
          <span class="status__dot" aria-hidden="true"></span>
          <span class="status__short" aria-hidden="true">
            ${a.open ? a.openShortLabel : a.closedShortLabel}
          </span>
          <span class="status__long">${a.open ? a.openLabel : a.closedLabel}</span>
          <span class="sr-only"> — go to contact</span>
        </a>

        <button class="theme-toggle" type="button" aria-label="Toggle color theme">
          <span class="theme-toggle__track" aria-hidden="true">
            <span class="theme-toggle__end theme-toggle__end--sun">${icons.sun}</span>
            <span class="theme-toggle__end theme-toggle__end--moon">${icons.moon}</span>
            <span class="theme-toggle__knob">
              <span class="theme-toggle__sun">${icons.sun}</span>
              <span class="theme-toggle__moon">${icons.moon}</span>
            </span>
          </span>
        </button>
      </div>
    </header>
  `;
}

// ─── Hero ──────────────────────────────────────────────────────────────────

/** Desktop-only large logo. Phones get a 1×1 placeholder, so it never costs them bandwidth. */
function heroLogo(p: Profile): SafeHtml {
  const { logo } = p.brand;
  return html`<div class="hero__art" data-enter="3">
    <picture data-parallax>
      <source
        media="(min-width: 1024px)"
        srcset="${srcsetOf(logo, [480, 720, 1040])}"
        sizes="(min-width: 1440px) 480px, 34vw"
      />
      <img
        class="hero__logo"
        data-lean
        src="${TRANSPARENT_PIXEL}"
        width="${logo.width}"
        height="${logo.height}"
        alt="${logo.alt}"
        decoding="async"
      />
    </picture>
  </div>`;
}

/** A stat as text: "350+", or "4 years". */
function statText(stat: Stat): string {
  return `${stat.value}${stat.atLeast ? '+' : ''}${stat.unit ? ` ${stat.unit}` : ''}`;
}

/** Desktop-only "engineer.ts" panel built from real profile facts. Decorative duplicate → aria-hidden. */
function heroCode(p: Profile): SafeHtml {
  const { person, credibility, availability } = p;
  const lines: [string, string][] = [
    ['name', person.name],
    ['role', person.title],
    ['focus', 'full-stack'],
    ['based', person.location],
  ];
  for (const stat of credibility.stats) {
    lines.push([stat.key, statText(stat)]);
  }
  lines.push(['status', availability.open ? 'available' : 'booked']);
  return html`<div class="hero__art" data-enter="3" aria-hidden="true">
    <div class="code-card" data-parallax>
      <div class="code-card__inner" data-lean data-spot>
        <div class="code-card__bar">
          <span></span><span></span><span></span>
          <span class="code-card__file">engineer.ts</span>
        </div>
        <pre class="code-card__body"><code><span class="tok-k">export const</span> <span class="tok-v">engineer</span> = {
${lines.map(
  ([k, v]) => html`  <span class="tok-p">${k}</span>: <span class="tok-s">'${v}'</span>,
`,
)}} <span class="tok-k">satisfies</span> <span class="tok-t">Engineer</span>;</code></pre>
      </div>
    </div>
  </div>`;
}

export function renderHero(p: Profile): SafeHtml {
  const { hero, person } = p;
  const first = hero.builds[0] ?? '';
  return html`
    <section class="hero" id="top" aria-labelledby="hero-title">
      <div class="hero__circuit" aria-hidden="true"></div>
      <div class="container grid">
        <div class="hero__copy">
          <p class="eyebrow" data-enter="0">${hero.eyebrow}</p>
          <h1 class="hero__title" id="hero-title">
            <span class="hero__name" data-enter="1">${person.name}</span>
            <span class="hero__role" data-enter="2">${person.title}</span>
          </h1>
          <p class="hero__value" data-enter="3">${hero.valueStatement}</p>

          <div class="builds" data-enter="4">
            <p class="builds__line">
              <span class="builds__lead">${hero.buildsLead}</span>
              <span class="builds__rotator" aria-hidden="true">
                ${hero.builds.map((b) => html`<span class="builds__sizer">${b}</span>`)}
                <span class="builds__live" data-builds="${JSON.stringify(hero.builds)}"
                  ><span class="builds__text">${first}</span><span class="builds__caret"></span
                ></span>
              </span>
              <span class="sr-only">${hero.builds.join(', ')}.</span>
            </p>
            <button
              class="builds__pause icon-btn icon-btn--sm"
              type="button"
              aria-pressed="false"
              hidden
            >
              <span class="builds__icon-pause">${icons.pause}</span>
              <span class="builds__icon-play">${icons.play}</span>
              <span class="sr-only">Pause animation</span>
            </button>
          </div>

          <div class="hero__ctas" data-enter="5">
            <a class="btn btn--primary" href="#work" data-magnetic>
              View work ${icons.arrowRight}
            </a>
            <a class="btn btn--secondary" href="#contact" data-magnetic>Contact</a>
          </div>
        </div>

        ${hero.visual === 'logo' ? heroLogo(p) : heroCode(p)}
      </div>
    </section>
  `;
}

// ─── Credibility ───────────────────────────────────────────────────────────

export function renderCredibility(p: Profile, opts: RenderOptions): SafeHtml {
  const c = p.credibility;
  const links = p.person.links;
  return html`
    <section class="cred" aria-labelledby="cred-title">
      <div class="container cred__bar" data-spot>
        <h2 class="sr-only" id="cred-title">At a glance</h2>
        <dl class="cred__list">
          ${c.stats.map(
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
                  ${stat.unit ? html`<span class="cred__unit">${stat.unit}</span>` : ''}
                </dd>
              </div>`,
          )}
          ${
            c.shippedProjects !== undefined && present(c.shippedProjects, opts)
              ? html`<div class="cred__item reveal">
                  <dt>Projects shipped</dt>
                  <dd>
                    ${maybe(
                      c.shippedProjects,
                      opts,
                      (n) => html`<span class="cred__value">${n}</span>`,
                    )}
                  </dd>
                </div>`
              : ''
          }
          ${
            present(c.coreTechnologies, opts)
              ? html`<div class="cred__item cred__item--wide reveal">
                  <dt>Core technologies</dt>
                  <dd>
                    ${maybe(
                      c.coreTechnologies,
                      opts,
                      (list) =>
                        html`<ul class="chips" role="list">
                          ${list.map((t) => html`<li class="chip">${t}</li>`)}
                        </ul>`,
                    )}
                  </dd>
                </div>`
              : ''
          }
          ${
            present(c.education, opts)
              ? html`<div class="cred__item cred__item--wide reveal">
                  <dt>Education</dt>
                  <dd>
                    ${maybe(c.education, opts, (e) => html`<span class="cred__text">${e}</span>`)}
                  </dd>
                </div>`
              : ''
          }
        </dl>
        <ul class="cred__links reveal" role="list" aria-label="Profiles">
          <li>
            <a class="link-pill" href="${links.github}" ${linkAttrs(links.github)}>
              ${icons.github} GitHub <span class="sr-only">(opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a class="link-pill" href="${links.linkedin}" ${linkAttrs(links.linkedin)}>
              ${icons.linkedin} LinkedIn <span class="sr-only">(opens in a new tab)</span>
            </a>
          </li>
          ${
            links.resume === undefined
              ? ''
              : maybe(
                  links.resume,
                  opts,
                  (href) =>
                    html`<li>
                <a class="link-pill" href="${href}" ${linkAttrs(href)}
                  >${icons.file} Résumé</a
                >
              </li>`,
                  (m) => html`<li>${m}</li>`,
                )
          }
        </ul>
      </div>
    </section>
  `;
}

// ─── Work ──────────────────────────────────────────────────────────────────

export function statusBadge(status: ProjectStatus): SafeHtml {
  return html`<span class="badge badge--${status}">${STATUS_LABEL[status]}</span>`;
}

function projectImage(project: Project, lone = false): SafeHtml {
  const img = project.image;
  if (!img) {
    return html`<div class="card__art" aria-hidden="true">
      <span>${initials(project.title)}</span>
    </div>`;
  }
  const srcset = srcsetOf(img);
  return html`<img
    class="card__img"
    src="${img.src}"
    srcset="${srcset}"
    sizes="${
      lone
        ? '(min-width: 1440px) 740px, (min-width: 1024px) 52vw, 92vw'
        : '(min-width: 1024px) 560px, (min-width: 768px) 45vw, 92vw'
    }"
    width="${img.width}"
    height="${img.height}"
    alt="${img.alt}"
    loading="lazy"
    decoding="async"
  />`;
}

export function stackChips(project: Project, opts: RenderOptions): SafeHtml | '' {
  return maybe(
    project.stack,
    opts,
    (list) =>
      html`<ul class="chips" role="list" aria-label="Stack">
        ${list.map((t) => html`<li class="chip">${t}</li>`)}
      </ul>`,
  );
}

export function renderProjectCard(
  project: Project,
  index: number,
  opts: RenderOptions,
  lone = false,
): SafeHtml {
  const dialogId = `project-${project.id}`;
  return html`
    <li class="project-grid__item reveal">
      <article
        class="card current-host"
        data-tilt
        data-perch
        data-spot
        aria-labelledby="${dialogId}-card-title"
      >
        <span class="current-ring" aria-hidden="true"></span>
        ${perchedDragon(index % 2 === 0 ? 'left' : 'right', project.id)} ${projectImage(project, lone)}
        <div class="card__body">
          <div class="card__meta">
            ${statusBadge(project.status)}
          </div>
          <h3 class="card__title" id="${dialogId}-card-title">${project.title}</h3>
          <p class="card__summary">${project.summary}</p>
          ${
            present(project.role, opts)
              ? html`<p class="card__role">
                  <span class="label">Role</span>
                  ${maybe(project.role, opts, (r) => html`<span>${r}</span>`)}
                </p>`
              : ''
          }
          ${stackChips(project, opts)}
          <div class="card__actions">
            <button
              class="btn btn--ghost card__open"
              type="button"
              data-dialog-open="${dialogId}"
              aria-haspopup="dialog"
              aria-label="Case study: ${project.title}"
            >
              Case study ${icons.arrowRight}
            </button>
            ${
              project.link
                ? html`<a
                    class="text-link card__link"
                    href="${project.link.href}"
                    ${linkAttrs(project.link.href)}
                  >
                    ${project.link.label} ${icons.arrowUpRight}
                    ${
                      external(project.link.href)
                        ? html`<span class="sr-only">(opens in a new tab)</span>`
                        : ''
                    }
                  </a>`
                : ''
            }
          </div>
        </div>
      </article>
    </li>
  `;
}

/**
 * Case-study screenshots. Portrait shots are phone screens; on wider screens the first
 * landscape shot spans two columns and a phone shot runs down the side (styles/components.css).
 * Each opens in the project's screenshot viewer (features/viewer.ts), which stays on the page.
 */
export function projectGallery(
  project: Project,
  layout: 'dialog' | 'page' = 'dialog',
): SafeHtml | '' {
  const shots = project.gallery ?? [];
  if (shots.length === 0) return '';
  const viewerId = `project-${project.id}-viewer`;
  let wide = 0;
  const list = html`<ul class="shots" role="list" data-shots="${viewerId}">
      ${shots.map((shot, index) => {
        const tall = shot.height > shot.width;
        const lead = !tall && wide++ === 0;
        // Rendered widths: the dialog is at most 44rem wide, the case-study page 60rem.
        const scale = layout === 'page' ? 1.45 : 1;
        const px = (n: number) => `${Math.round(n * scale)}px`;
        const sizes = tall
          ? `(min-width: 640px) ${px(200)}, 70vw`
          : lead
            ? `(min-width: 640px) ${px(420)}, 88vw`
            : `(min-width: 640px) ${px(200)}, 88vw`;
        return html`<li class="shot${tall ? ' shot--tall' : lead ? ' shot--lead' : ''}">
          <figure>
            <button
              class="shot__frame"
              type="button"
              data-viewer-open="${viewerId}"
              data-index="${index}"
              aria-haspopup="dialog"
            >
              <img
                src="${shot.src}"
                srcset="${srcsetOf(shot)}"
                sizes="${sizes}"
                width="${shot.width}"
                height="${shot.height}"
                alt="${shot.alt}"
                loading="lazy"
                decoding="async"
              />
              <span class="sr-only">(enlarge)</span>
            </button>
            <figcaption>${shot.caption}</figcaption>
          </figure>
        </li>`;
      })}
    </ul>`;
  return layout === 'page'
    ? list
    : html`<section class="dialog__section">
        <h4>Screens</h4>
        ${list}
      </section>`;
}

/**
 * A full-screen viewer for a project's screenshots. In the case-study dialog it is nested
 * in the dialog, so Escape or Close returns there. features/viewer.ts fills in the image.
 */
export function projectViewer(project: Project): SafeHtml | '' {
  const count = project.gallery?.length ?? 0;
  if (count === 0) return '';
  const id = `project-${project.id}-viewer`;
  return html`<dialog class="viewer" id="${id}" aria-label="${project.title} screens">
    <div class="viewer__bar">
      <p class="viewer__count" aria-live="polite">
        <span data-viewer-index>1</span> of ${String(count)}
      </p>
      <button class="icon-btn viewer__close" type="button" data-viewer-close>
        ${icons.close}<span class="sr-only">Close screenshot</span>
      </button>
    </div>
    <figure class="viewer__figure">
      <img data-viewer-img alt="" sizes="100vw" decoding="async" />
      <figcaption data-viewer-caption></figcaption>
    </figure>
    ${
      count > 1
        ? html`<div class="viewer__nav">
            <button class="icon-btn viewer__step viewer__step--prev" type="button" data-viewer-step="-1">
              ${icons.arrowRight}<span class="sr-only">Previous screenshot</span>
            </button>
            <button class="icon-btn viewer__step" type="button" data-viewer-step="1">
              ${icons.arrowRight}<span class="sr-only">Next screenshot</span>
            </button>
          </div>`
        : ''
    }
  </dialog>`;
}

export function renderProjectDialog(project: Project, opts: RenderOptions): SafeHtml {
  const id = `project-${project.id}`;
  const parts = [
    ['Problem', project.problem],
    ['Approach', project.approach],
    ['Outcome', project.outcome],
  ] as const;
  const visible = parts.filter(([, v]) => present(v, opts));

  return html`
    <dialog class="dialog" id="${id}" aria-labelledby="${id}-title">
      <div class="dialog__panel">
        <div class="dialog__head">
          <div>
            ${statusBadge(project.status)}
            <h3 class="dialog__title" id="${id}-title">${project.title}</h3>
            <p class="dialog__summary">${project.summary}</p>
          </div>
          <button class="icon-btn dialog__close" type="button" data-dialog-close>
            ${icons.close}<span class="sr-only">Close</span>
          </button>
        </div>

        ${
          present(project.role, opts) || present(project.stack, opts)
            ? html`<dl class="dialog__meta">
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

        <div class="dialog__body">
          ${
            visible.length === 0
              ? html`<p class="dialog__empty">
                  This project is early. A full write-up will follow as it develops.
                </p>`
              : visible.map(
                  ([label, value]) =>
                    html`<section class="dialog__section">
                      <h4>${label}</h4>
                      ${maybe(
                        value,
                        opts,
                        (text) => html`<p>${text}</p>`,
                        (m) => html`<p>${m}</p>`,
                      )}
                    </section>`,
                )
          }
          ${projectGallery(project)}
        </div>

        ${
          project.link || project.caseStudy
            ? html`<div class="dialog__foot">
                ${
                  project.caseStudy
                    ? html`<a class="btn btn--primary" href="${caseStudyPath(project)}">
                        Read the full case study ${icons.arrowRight}
                      </a>`
                    : ''
                }
                ${
                  project.link
                    ? html`<a
                  class="btn btn--secondary"
                  href="${project.link.href}"
                  ${linkAttrs(project.link.href)}
                >
                  ${project.link.label} ${icons.arrowUpRight}
                  ${
                    external(project.link.href)
                      ? html`<span class="sr-only">(opens in a new tab)</span>`
                      : ''
                  }
                </a>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>
      ${projectViewer(project)}
    </dialog>
  `;
}

export function renderWork(p: Profile, opts: RenderOptions): SafeHtml {
  return html`
    <section class="section" id="work" aria-labelledby="work-title" tabindex="-1">
      <div class="circuit-field" aria-hidden="true"></div>
      <div class="container">
        <header class="section__head work__head reveal">
          <p class="eyebrow">Work</p>
          <h2 class="section__title" id="work-title">${p.work.heading}</h2>
          <p class="section__intro">${p.work.intro}</p>
          <ol class="span" role="list" aria-label="End to end">
            ${p.work.span.map(
              (layer, i) =>
                html`<li class="span__layer" style="--i: ${i}">
                  <span class="span__pad" aria-hidden="true"></span>${layer}
                </li>`,
            )}
          </ol>
        </header>
        <ul class="project-grid" role="list">
          ${p.work.projects.map((project, i) =>
            renderProjectCard(project, i, opts, p.work.projects.length === 1),
          )}
        </ul>
        ${p.work.projects.map((project) => renderProjectDialog(project, opts))}
      </div>
    </section>
  `;
}

// ─── Capabilities & approach ───────────────────────────────────────────────

/**
 * Capabilities as a circuit bento: on wide screens the cards alternate wide and narrow
 * (7 + 5, then 5 + 7 columns) so the grid reads as one composition. Each card carries a
 * circuit emblem that draws itself in when revealed, a faint board texture in one corner,
 * and a perched dragon, as the project card does. A bus trace runs through the gaps between
 * the cards (features/board.ts draws it) and, as on the Approach pipeline, a current runs
 * along it on scroll and powers each card as it arrives.
 */
export function renderCapabilities(p: Profile): SafeHtml {
  const items = p.capabilities.items;
  // Wide cards: first and last of each group of four, and a lone last card spans the row.
  const shape = (i: number) => {
    if (i === items.length - 1 && i % 2 === 0) return 'pillar--full';
    return i % 4 === 0 || i % 4 === 3 ? 'pillar--wide' : 'pillar--narrow';
  };
  return html`
    <section
      class="section section--alt"
      id="capabilities"
      aria-labelledby="capabilities-title"
      tabindex="-1"
    >
      <div class="circuit-field" aria-hidden="true"></div>
      <div class="container grid">
        <header class="section__head reveal">
          <p class="eyebrow">Capabilities</p>
          <h2 class="section__title" id="capabilities-title">${p.capabilities.heading}</h2>
          <p class="section__intro">${p.capabilities.intro}</p>
        </header>
        <div class="board" data-board>
          <svg class="board__bus" aria-hidden="true" focusable="false"></svg>
          <ul class="pillars" role="list">
          ${items.map(
            (item, i) => html`
              <li class="pillar ${shape(i)} emblem-host reveal" data-tilt data-perch data-spot>
                <span class="pillar__circuit" aria-hidden="true"></span>
                ${perchedDragon(i % 2 === 0 ? 'left' : 'right', `pillar-${i + 1}`)}
                <span class="pillar__emblem">
                  ${emblem(item.emblem ?? EMBLEM_ORDER[i % EMBLEM_ORDER.length] ?? 'compass')}
                </span>
                <h3 class="pillar__title">${item.title}</h3>
                <p class="pillar__body">${item.body}</p>
              </li>
            `,
          )}
          </ul>
        </div>
      </div>
    </section>
  `;
}

/**
 * Approach as a circuit pipeline: a bus trace runs down the section and each step is a
 * card branching off it (alternating sides on wide screens). features/pipeline.ts sends a
 * current down the bus as the section scrolls past and lights each step as it arrives.
 * Without JS every step is lit. A dragon perches on every card, on its outer corner, away
 * from the bus.
 */
export function renderApproach(p: Profile): SafeHtml {
  const steps = p.approach.steps;
  return html`
    <section class="section" id="approach" aria-labelledby="approach-title" tabindex="-1">
      <div class="circuit-field" aria-hidden="true"></div>
      <div class="container">
        <header class="section__head reveal">
          <p class="eyebrow">Approach</p>
          <h2 class="section__title" id="approach-title">${p.approach.heading}</h2>
          <p class="section__intro">${p.approach.intro}</p>
        </header>
        <div class="pipeline" data-pipeline>
          <span class="pipeline__bus" aria-hidden="true">
            <span class="pipeline__current"></span>
            <span class="pipeline__spark"></span>
          </span>
          <ol class="steps" role="list">
            ${steps.map(
              (step, i) => html`
                <li class="step reveal" data-step>
                  <span class="step__node" aria-hidden="true"></span>
                  <span class="step__branch" aria-hidden="true"></span>
                  <div
                    class="step__card emblem-host"
                    data-tilt
                    data-spot
                    data-perch
                  >
                    <span class="step__circuit" aria-hidden="true"></span>
                    ${perchedDragon(i % 2 === 0 ? 'left' : 'right', `step-${i + 1}`)}
                    <span class="step__emblem">
                      ${emblem(
                        step.emblem ?? STEP_EMBLEM_ORDER[i % STEP_EMBLEM_ORDER.length] ?? 'compass',
                      )}
                    </span>
                    <h3 class="step__title">${step.title}</h3>
                    <p class="step__body">${step.body}</p>
                  </div>
                </li>
              `,
            )}
          </ol>
        </div>
      </div>
    </section>
  `;
}

// ─── Contact ───────────────────────────────────────────────────────────────

export function renderContact(p: Profile): SafeHtml {
  const { contact, person } = p;
  return html`
    <section
      class="section section--alt"
      id="contact"
      aria-labelledby="contact-title"
      tabindex="-1"
    >
      <div class="circuit-field" aria-hidden="true"></div>
      <div class="container grid">
        <div class="contact__intro reveal">
          <p class="eyebrow">Contact</p>
          <h2 class="section__title" id="contact-title">${contact.heading}</h2>
          <p class="section__intro">${contact.intro}</p>

          <div class="email-card current-host" data-spot>
            <span class="current-ring" aria-hidden="true"></span>
            <p class="email-card__label" id="email-label">Email</p>
            <div class="email-card__row">
              <a class="email-card__address" href="mailto:${person.email}">${person.email}</a>
              <button
                class="copy-btn"
                type="button"
                data-copy="${person.email}"
                aria-describedby="email-label"
              >
                <span class="copy-btn__icon copy-btn__icon--copy">${icons.copy}</span>
                <span class="copy-btn__icon copy-btn__icon--done">${icons.check}</span>
                <span class="copy-btn__text">Copy</span>
              </button>
            </div>
            <p class="copy-status" role="status" aria-live="polite"></p>
          </div>
        </div>

        <form
          class="contact-form reveal"
          data-perch
          data-spot
          novalidate
          data-contact
          data-to="${person.email}"
          data-subject-prefix="${contact.subjectPrefix}"
          aria-labelledby="contact-form-title"
        >
          ${perchedDragon('right', 'contact')}
          <h3 class="contact-form__title" id="contact-form-title">Send a project note</h3>
          <p class="contact-form__hint">All fields except project type are required.</p>

          <div class="field">
            <label for="cf-name">Name</label>
            <input
              id="cf-name"
              name="name"
              type="text"
              autocomplete="name"
              required
              maxlength="120"
              aria-describedby="cf-name-error"
            />
            <p class="field__error" id="cf-name-error" aria-live="polite" hidden></p>
          </div>

          <div class="field">
            <label for="cf-email">Email</label>
            <input
              id="cf-email"
              name="email"
              type="email"
              inputmode="email"
              autocomplete="email"
              spellcheck="false"
              required
              aria-describedby="cf-email-error"
            />
            <p class="field__error" id="cf-email-error" aria-live="polite" hidden></p>
          </div>

          <div class="field">
            <label for="cf-type"
              >Project type <span class="field__optional">(optional)</span></label
            >
            <select id="cf-type" name="projectType">
              <option value="">Choose one</option>
              ${contact.projectTypes.map((t) => html`<option value="${t}">${t}</option>`)}
            </select>
          </div>

          <div class="field">
            <label for="cf-message">What are you working on?</label>
            <textarea
              id="cf-message"
              name="message"
              rows="6"
              required
              maxlength="4000"
              aria-describedby="cf-message-hint cf-message-error"
            ></textarea>
            <p class="field__hint" id="cf-message-hint">
              A few sentences on the goal, timeline, and anything already built. At least 20
              characters.
            </p>
            <p class="field__error" id="cf-message-error" aria-live="polite" hidden></p>
          </div>

          <!-- inert keeps the honeypot out of focus and the accessibility tree while bots still see it. -->
          <div class="hp" aria-hidden="true" inert>
            <label for="cf-website">Leave this field empty</label>
            <input id="cf-website" name="website" type="text" tabindex="-1" autocomplete="off" />
          </div>

          <div class="contact-form__actions">
            <button class="btn btn--primary" type="submit" data-magnetic>
              Open email draft ${icons.arrowRight}
            </button>
            <p class="contact-form__note">
              Opens your email app with this message filled in. Nothing is sent until you press
              send.
            </p>
          </div>
          <div class="form-status" role="status" aria-live="polite" tabindex="-1"></div>
        </form>
      </div>
    </section>
  `;
}

// ─── Footer ────────────────────────────────────────────────────────────────

export function renderFooter(p: Profile, opts: RenderOptions, home = ''): SafeHtml {
  const { person } = p;
  return html`
    <footer class="site-footer">
      <div class="circuit-field" aria-hidden="true"></div>
      <div class="container site-footer__closing">
        <p class="site-footer__statement">Have something worth building?</p>
        <a class="btn btn--primary" href="${home}#contact" data-magnetic>
          Start a conversation ${icons.arrowRight}
        </a>
      </div>
      <div class="container site-footer__inner">
        <div class="site-footer__brand">
          <span class="site-footer__mark">
            <img
              src="${srcFor(p.brand.logo, 96)}"
              srcset="${srcsetOf(p.brand.logo, [96, 192])}"
              sizes="40px"
              width="40"
              height="${Math.round((40 * p.brand.logo.height) / p.brand.logo.width)}"
              alt=""
              loading="lazy"
              decoding="async"
            />
          </span>
          <div>
            <p class="site-footer__name">The Dragon&#39;s Hoard</p>
            <p class="site-footer__copy">${person.title} · © ${opts.year}</p>
          </div>
        </div>
        <ul class="site-footer__links" role="list">
          <li>
            <a href="${person.links.github}" ${linkAttrs(person.links.github)}
              >GitHub
              ${
                external(person.links.github)
                  ? html`<span class="sr-only">(opens in a new tab)</span>`
                  : ''
              }</a
            >
          </li>
          <li>
            <a href="${person.links.linkedin}" ${linkAttrs(person.links.linkedin)}
              >LinkedIn
              ${
                external(person.links.linkedin)
                  ? html`<span class="sr-only">(opens in a new tab)</span>`
                  : ''
              }</a
            >
          </li>
          <li><a href="mailto:${person.email}">Email</a></li>
          <li><a href="#top">Back to top</a></li>
        </ul>
        <p class="site-footer__built">Built with Vite and TypeScript.</p>
      </div>
      <div class="site-footer__edge" aria-hidden="true"></div>
    </footer>
  `;
}

// ─── The hoard coin: page loader ───────────────────────────────────────

/** Depths of the stacked discs that make the coin's edge (faces sit at ±2px). */
const COIN_EDGE_DEPTHS = [-1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75];

/** A 3D coin with the same mark on both faces (styles/coin.css). Decorative. */
function coin(mark: SafeHtml, modifier: string): SafeHtml {
  return html`<span class="coin coin--${modifier}" aria-hidden="true">
    ${COIN_EDGE_DEPTHS.map((z) => html`<span class="coin__edge" style="--z: ${z}px"></span>`)}
    <span class="coin__face">${mark}</span>
    <span class="coin__face coin__face--back">${mark}</span>
  </span>`;
}

/**
 * The page "thinking": the dragon medallion from the header, struck as a coin, spinning on
 * its edge while the page loads. features/loader.ts fades it out once the page is ready.
 * It never takes clicks, and CSS clears it on its own if script never runs
 * (styles/loader.css). It shares the header logo's image files, so nothing extra loads.
 */
export function renderLoader(p: Profile): SafeHtml {
  const logo = html`<img
    class="coin__logo"
    src="${srcFor(p.brand.logo, 256)}"
    srcset="${srcsetOf(p.brand.logo, [96, 192, 256])}"
    sizes="8.5rem"
    width="${MEDALLION_LOGO_PX}"
    height="${Math.round((MEDALLION_LOGO_PX * p.brand.logo.height) / p.brand.logo.width)}"
    alt=""
    loading="lazy"
  />`;
  // Lazy: on a later page of a visit the coin is hidden, so its logo is never fetched.
  return html`<div class="loader" data-loader aria-hidden="true">
    ${coin(logo, 'loader')}
    <span class="loader__shadow"></span>
  </div>`;
}

/**
 * A plain link to #top (works without JS). Inside, a coin from the hoard turns over as
 * you read while a thin ring fills around it; at the end of the page it lands face up.
 */
/** Pins along each side of the back-to-top chip, as [x1, y1, x2, y2]. */
const CHIP_PINS = [18, 28, 38].flatMap((n) => [
  [n, 3, n, 9],
  [n, 47, n, 53],
  [3, n, 9, n],
  [47, n, 53, n],
]);

/**
 * Back to top as a chip on the board (styles/to-top.css, features/to-top.ts). A trace
 * runs round the chip as you read and a current climbs the arrow's stem; at the end of
 * the page the pins light. Decorative SVG; the link is named by its visually hidden text.
 */
export function renderToTop(): SafeHtml {
  const stem = 'M28 40V17';
  const arrow = 'M28 40V17M20.5 24.5 28 17l7.5 7.5';
  return html`<a class="to-top" href="#top" data-to-top>
    <svg class="to-top__chip" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <g class="to-top__pins">
        ${CHIP_PINS.map(([x1, y1, x2, y2]) => html`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`)}
      </g>
      <rect class="to-top__body" x="9" y="9" width="38" height="38" rx="7" />
      <rect
        class="to-top__progress"
        x="9"
        y="9"
        width="38"
        height="38"
        rx="7"
        pathLength="100"
      />
      <path class="to-top__arrow" d="${arrow}" />
      <path class="to-top__current" d="${stem}" pathLength="1" />
      <path class="to-top__pulse" d="${arrow}" pathLength="1" />
      <circle class="to-top__pad" cx="28" cy="40" r="2.6" />
      <circle class="to-top__pad" cx="20.5" cy="24.5" r="1.8" />
      <circle class="to-top__pad" cx="35.5" cy="24.5" r="1.8" />
    </svg>
    <span class="sr-only">Back to top</span>
  </a>`;
}

// ─── Page ──────────────────────────────────────────────────────────────────

export function renderBody(p: Profile, opts: RenderOptions): SafeHtml {
  return html`
    ${renderLoader(p)} ${renderHeader(p)}
    <main id="main" tabindex="-1">
      ${renderHero(p)} ${renderCredibility(p, opts)} ${renderWork(p, opts)} ${renderCapabilities(p)}
      ${renderApproach(p)} ${renderContact(p)}
      ${renderToTop()}
    </main>
    ${renderFooter(p, opts)}
  `;
}
