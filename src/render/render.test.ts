// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { profile } from '../content/profile.ts';
import { todo, type Profile } from '../content/types.ts';
import { caseStudyProjects, renderCaseStudyBody } from './case-study.ts';
import { renderNotFoundBody, renderNotFoundHead } from './not-found.ts';
import { renderResumeBody, renderResumeHead, resumeProjects } from './resume.ts';
import { renderBody, renderProjectCard, srcsetOf } from './sections.ts';
import {
  absoluteUrl,
  basePath,
  personJsonLd,
  renderCaseStudyHead,
  renderHead,
  renderRobots,
  renderSitemap,
  safeJson,
} from './seo.ts';

const prod = { showTodos: false, year: 2026 };
const dev = { showTodos: true, year: 2026 };

function parse(markup: string): Document {
  return new DOMParser().parseFromString(`<!doctype html><body>${markup}</body>`, 'text/html');
}

describe('page body', () => {
  const doc = parse(renderBody(profile, prod).value);

  it('has exactly one h1 that names the person and role', () => {
    const h1s = doc.querySelectorAll('h1');
    expect(h1s).toHaveLength(1);
    expect(h1s[0]?.textContent).toContain(profile.person.name);
    expect(h1s[0]?.textContent).toContain(profile.person.title);
  });

  it('has landmarks and a skip link that targets main', () => {
    expect(doc.querySelector('header')).not.toBeNull();
    expect(doc.querySelector('nav[aria-label]')).not.toBeNull();
    expect(doc.querySelector('main#main')).not.toBeNull();
    expect(doc.querySelector('footer')).not.toBeNull();
    expect(doc.querySelector('a.skip-link')?.getAttribute('href')).toBe('#main');
  });

  it('never skips a heading level in page flow', () => {
    const levels = [...doc.querySelectorAll('main h1, main h2, main h3, main h4')]
      .filter((h) => !h.closest('dialog'))
      .map((h) => Number(h.tagName[1]));
    levels.reduce((prev, level) => {
      expect(level - prev).toBeLessThanOrEqual(1);
      return level;
    });
  });

  it('every nav link points at a section that exists', () => {
    const links = [...doc.querySelectorAll<HTMLAnchorElement>('.site-nav a')];
    expect(links.length).toBeGreaterThanOrEqual(4);
    for (const a of links) {
      const id = a.getAttribute('href')?.slice(1) ?? '';
      expect(doc.getElementById(id), `#${id}`).not.toBeNull();
    }
  });

  it('renders one card and one dialog per project, wired together', () => {
    const cards = doc.querySelectorAll('.card');
    expect(cards).toHaveLength(profile.work.projects.length);
    for (const opener of doc.querySelectorAll<HTMLElement>('[data-dialog-open]')) {
      const dialog = doc.getElementById(opener.dataset.dialogOpen ?? '');
      expect(dialog?.tagName).toBe('DIALOG');
      expect(dialog?.getAttribute('aria-labelledby')).toBeTruthy();
    }
  });

  it('shows the availability status from the content file', () => {
    expect(doc.querySelector('.status')?.textContent).toContain(profile.availability.openLabel);
    const closed: Profile = {
      ...profile,
      availability: { ...profile.availability, open: false },
    };
    const closedDoc = parse(renderBody(closed, prod).value);
    expect(closedDoc.querySelector('.status--closed')?.textContent).toContain(
      profile.availability.closedLabel,
    );
  });

  it('labels every form control and links errors via aria-describedby', () => {
    const form = doc.querySelector('form[data-contact]');
    expect(form?.hasAttribute('novalidate')).toBe(true);
    for (const control of form?.querySelectorAll('input, select, textarea') ?? []) {
      const id = control.getAttribute('id');
      expect(doc.querySelector(`label[for="${id}"]`), `label for ${id}`).not.toBeNull();
    }
    for (const field of ['name', 'email', 'message']) {
      const described = doc.getElementById(`cf-${field}`)?.getAttribute('aria-describedby');
      expect(described).toContain(`cf-${field}-error`);
    }
  });

  it('hides the honeypot from people and assistive tech', () => {
    const hp = doc.querySelector('.hp');
    expect(hp?.getAttribute('aria-hidden')).toBe('true');
    // inert keeps the input out of focus and the accessibility tree (axe aria-hidden-focus).
    expect(hp?.hasAttribute('inert')).toBe(true);
    expect(hp?.querySelector('input')?.getAttribute('tabindex')).toBe('-1');
  });

  it('names the status pill as a link to contact', () => {
    const status = doc.querySelector('.status');
    expect(status?.textContent).toContain('go to contact');
    expect(status?.getAttribute('href')).toBe('#contact');
  });

  it('includes the "Built with" line and the year', () => {
    const footer = doc.querySelector('footer')?.textContent ?? '';
    expect(footer).toContain('Built with Vite and TypeScript');
    expect(footer).toContain('© 2026');
  });
});

describe('TODO handling', () => {
  // The live profile is fully filled in; this fixture puts placeholders back.
  const withTodos: Profile = structuredClone(profile);
  withTodos.credibility.shippedProjects = todo('Number of projects you have shipped to real users');
  withTodos.person.links.resume = todo('Add a résumé');
  const [first] = withTodos.work.projects;
  if (first) {
    first.problem = todo('problem');
    first.approach = todo('approach');
    first.outcome = todo('outcome');
    first.role = todo('role');
    first.stack = todo('stack');
  }

  it('omits every TODO from production markup', () => {
    const markup = renderBody(withTodos, prod).value;
    expect(markup).not.toMatch(/TODO/);
    expect(markup).not.toContain('class="todo"');
  });

  it('shows TODO markers in development', () => {
    const markup = renderBody(withTodos, dev).value;
    expect(markup).toContain('class="todo"');
    expect(markup).toContain('TODO: Number of projects you have shipped to real users');
  });

  it('gives an all-TODO case study a graceful empty state in production', () => {
    const doc = parse(renderBody(withTodos, prod).value);
    const dialog = doc.getElementById(`project-${first?.id ?? ''}`);
    expect(dialog?.querySelector('.dialog__empty')).not.toBeNull();
  });
});

describe('project images', () => {
  it('renders srcset, sizes, explicit dimensions and lazy loading', () => {
    const [first] = profile.work.projects;
    if (!first) throw new Error('fixture needs a project');
    const card = renderProjectCard(
      {
        ...first,
        image: {
          src: '/work/a-800.webp',
          srcset: { 400: '/work/a-400.webp', 800: '/work/a-800.webp' },
          alt: 'Dashboard screenshot',
          width: 800,
          height: 350,
        },
      },
      0,
      prod,
    ).value;
    const img = parse(card).querySelector('img');
    expect(img?.getAttribute('srcset')).toBe('/work/a-400.webp 400w, /work/a-800.webp 800w');
    expect(img?.getAttribute('sizes')).toBeTruthy();
    expect(img?.getAttribute('width')).toBe('800');
    expect(img?.getAttribute('height')).toBe('350');
    expect(img?.getAttribute('loading')).toBe('lazy');
    expect(img?.getAttribute('alt')).toBe('Dashboard screenshot');
  });
});

describe('case-study screenshots', () => {
  const doc = parse(renderBody(profile, prod).value);
  const dialog = doc.getElementById('project-veldrune');
  const shots = [...(dialog?.querySelectorAll('ul.shots .shot') ?? [])];

  it('renders every gallery image with dimensions, lazy loading, alt text and a caption', () => {
    const gallery = profile.work.projects.find((p) => p.id === 'veldrune')?.gallery ?? [];
    expect(gallery.length).toBeGreaterThan(0);
    expect(shots).toHaveLength(gallery.length);
    shots.forEach((shot, i) => {
      const img = shot.querySelector('img');
      expect(img?.getAttribute('width')).toBe(String(gallery[i]?.width));
      expect(img?.getAttribute('height')).toBe(String(gallery[i]?.height));
      expect(img?.getAttribute('loading')).toBe('lazy');
      expect(img?.getAttribute('alt')).toBe(gallery[i]?.alt);
      expect(shot.querySelector('figcaption')?.textContent?.trim()).toBe(gallery[i]?.caption);
    });
    // Portrait shots lay out as phone screens; the first landscape shot leads.
    expect(shots[0]?.classList.contains('shot--lead')).toBe(true);
    expect(shots.filter((s) => s.classList.contains('shot--tall'))).toHaveLength(
      gallery.filter((g) => g.height > g.width).length,
    );
  });

  it('opens screenshots in a viewer on the page, never a new tab', () => {
    expect(dialog?.querySelector('ul.shots a')).toBeNull();
    const buttons = [...(dialog?.querySelectorAll('ul.shots button') ?? [])];
    expect(buttons.map((b) => b.getAttribute('data-index'))).toEqual(
      shots.map((_, i) => String(i)),
    );
    const viewer = doc.getElementById('project-veldrune-viewer');
    expect(viewer?.tagName).toBe('DIALOG');
    // Nested in the case study, so closing it returns there.
    expect(viewer?.parentElement).toBe(dialog);
    expect(buttons.every((b) => b.getAttribute('data-viewer-open') === viewer?.id)).toBe(true);
    expect(viewer?.querySelector('[data-viewer-close] .sr-only')?.textContent).toBe(
      'Close screenshot',
    );
    expect(viewer?.querySelectorAll('[data-viewer-step]')).toHaveLength(2);
  });
});

describe('404 page', () => {
  const doc = parse(renderNotFoundBody(profile, prod).value);
  const head = parse(renderNotFoundHead(profile).value);

  it('says the page is missing, in one h1, without the loader', () => {
    expect([...doc.querySelectorAll('h1')].map((h) => h.textContent?.trim())).toEqual([
      'Page not found',
    ]);
    expect(doc.querySelector('[data-loader]')).toBeNull();
    expect(doc.querySelector('main#main')).not.toBeNull();
  });

  it('routes to the pages the site has, with root-relative links that work at any depth', () => {
    const links = [...doc.querySelectorAll('.nf-routes a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual([
      '/',
      ...caseStudyProjects(profile).map((project) => `/work/${project.id}/`),
      '/resume/',
      '/#contact',
    ]);
    for (const a of doc.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href') ?? '';
      expect(href, href).toMatch(/^(\/|#|https?:|mailto:)/);
    }
  });

  it('stays out of search results and claims no canonical address', () => {
    expect(head.querySelector('title')?.textContent).toBe(
      `Page not found · ${profile.person.name}`,
    );
    expect(head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(head.querySelector('link[rel="canonical"]')).toBeNull();
  });
});

describe('résumé page', () => {
  const doc = parse(renderResumeBody(profile, prod).value);
  const head = parse(renderResumeHead(profile).value);
  const sheet = doc.querySelector('article.resume');

  it('has one h1 naming the person, and sections in résumé order', () => {
    expect([...doc.querySelectorAll('h1')].map((h) => h.textContent?.trim())).toEqual([
      profile.person.name,
    ]);
    expect([...(sheet?.querySelectorAll('h2') ?? [])].map((h) => h.textContent)).toEqual([
      'Summary',
      'Skills',
      'Projects',
      'Education',
    ]);
    expect(doc.querySelector('[data-loader]')).toBeNull();
  });

  it('lists contact details as readable addresses that also print', () => {
    const contact = [...(sheet?.querySelectorAll('.resume__contact li') ?? [])].map((li) =>
      li.textContent?.trim(),
    );
    expect(contact).toEqual([
      profile.person.location,
      profile.person.email,
      'thedragonshoard.dev',
      'github.com/The-Dragon-s-Hoard',
      'linkedin.com/in/theunprofessionalprofessional',
    ]);
  });

  it('shows each project with its period, role, highlights and stack', () => {
    const projects = resumeProjects(profile);
    expect(projects.map((p) => p.id)).toEqual(['veldrune']);
    const entry = sheet?.querySelector('.resume__entry');
    const veldrune = projects[0];
    expect(entry?.querySelector('.resume__period')?.textContent).toBe(veldrune?.period);
    expect(
      [...(entry?.querySelectorAll('.resume__bullets li') ?? [])].map((li) => li.textContent),
    ).toEqual(veldrune?.highlights);
    expect(entry?.querySelector('a[href="/work/veldrune/"]')).not.toBeNull();
  });

  it('offers the PDF for download, and the home page links to the résumé', () => {
    const download = doc.querySelector('a[download]');
    expect(download?.getAttribute('href')).toBe('/resume.pdf');
    expect(download?.getAttribute('download')).toBe(profile.resume.pdfName);
    const home = parse(renderBody(profile, prod).value);
    expect(home.querySelector('.cred__links a[href="/resume/"]')?.textContent).toContain('Résumé');
  });

  it('has its own head and is in the sitemap', () => {
    expect(head.querySelector('title')?.textContent).toBe(`Résumé · ${profile.person.name}`);
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${profile.site.url}/resume/`,
    );
    expect(head.querySelector('link[type="application/pdf"]')?.getAttribute('href')).toBe(
      `${profile.site.url}/resume.pdf`,
    );
    expect(renderSitemap(profile, new Date('2026-12-16'))).toContain(
      `<loc>${profile.site.url}/resume/</loc>`,
    );
  });
});

describe('loading coin', () => {
  it('loads its logo lazily, so a skipped coin never fetches it', () => {
    const doc = parse(renderBody(profile, prod).value);
    const imgs = [...doc.querySelectorAll('[data-loader] img')];
    expect(imgs.length).toBeGreaterThan(0);
    expect(imgs.every((img) => img.getAttribute('loading') === 'lazy')).toBe(true);
  });
});

describe('work section head', () => {
  const doc = parse(renderBody(profile, prod).value);
  const head = doc.querySelector('#work .work__head');

  it('has the circuit eyebrow every other section has', () => {
    expect(head?.querySelector('.eyebrow')?.textContent).toBe('Work');
  });

  it('draws "end to end" as one ordered trace of layers, with decorative pads', () => {
    const layers = [...(head?.querySelectorAll('ol.span > li') ?? [])];
    expect(layers.map((li) => li.textContent?.trim())).toEqual(profile.work.span);
    expect(head?.querySelector('ol.span')?.getAttribute('aria-label')).toBe('End to end');
    expect(layers.every((li) => li.querySelector('.span__pad')?.getAttribute('aria-hidden'))).toBe(
      true,
    );
  });
});

describe('case-study page', () => {
  const project = profile.work.projects.find((p) => p.id === 'veldrune');
  if (!project?.caseStudy) throw new Error('Veldrune needs a case study');
  const doc = parse(renderCaseStudyBody(profile, project, prod).value);
  const head = parse(renderCaseStudyHead(profile, project).value);

  it('is listed, and the home page links to it', () => {
    expect(caseStudyProjects(profile).map((p) => p.id)).toEqual(['veldrune']);
    const home = parse(renderBody(profile, prod).value);
    expect(home.querySelector('#project-veldrune a[href="/work/veldrune/"]')).not.toBeNull();
  });

  it('has one h1 naming the project, breadcrumbs, and no loader', () => {
    expect([...doc.querySelectorAll('h1')].map((h) => h.textContent?.trim())).toEqual(['Veldrune']);
    const crumbs = doc.querySelector('nav[aria-label="Breadcrumb"]');
    expect([...(crumbs?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'))).toEqual([
      '/',
      '/#work',
    ]);
    expect(crumbs?.querySelector('[aria-current="page"]')?.textContent).toBe('Veldrune');
    expect(doc.querySelector('[data-loader]')).toBeNull();
  });

  it('points header and footer links back at the home page', () => {
    const nav = [...doc.querySelectorAll('.site-nav__link')].map((a) => a.getAttribute('href'));
    expect(nav).toEqual(['/#work', '/#capabilities', '/#approach', '/#contact']);
    expect(doc.querySelector('.brand')?.getAttribute('href')).toBe('/');
    expect(doc.querySelector('.status')?.getAttribute('href')).toBe('/#contact');
    expect(doc.querySelector('.site-footer .btn')?.getAttribute('href')).toBe('/#contact');
    // Same-page anchors still work: #top is the page's hero, #main its content.
    expect(doc.getElementById('top')).not.toBeNull();
    expect(doc.getElementById('main')).not.toBeNull();
  });

  it('shows the figures with screen-reader text, the story, and the screens', () => {
    const figures = project.caseStudy?.figures ?? [];
    const items = [...doc.querySelectorAll('.cs-figures .cred__item')];
    expect(items).toHaveLength(figures.length);
    items.forEach((item, i) => {
      const f = figures[i];
      expect(item.querySelector('.sr-only')?.textContent).toBe(
        f?.atLeast ? `${f.value}+` : String(f?.value),
      );
    });
    expect([...doc.querySelectorAll('.cs-part h2')].map((h) => h.textContent)).toEqual([
      'Problem',
      'Approach',
      'Outcome',
    ]);
    expect(doc.querySelectorAll('#screens .shot')).toHaveLength(project.gallery?.length ?? 0);
    expect(doc.getElementById('project-veldrune-viewer')?.tagName).toBe('DIALOG');
  });

  it('has its own title, canonical URL, description and breadcrumbs data', () => {
    expect(head.querySelector('title')?.textContent).toContain('Veldrune');
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${profile.site.url}/work/veldrune/`,
    );
    expect(head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      project.caseStudy?.description,
    );
    const ld = JSON.parse(
      head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}',
    ) as Record<string, unknown>;
    expect(ld['@type']).toBe('BreadcrumbList');
  });

  it('is in the sitemap', () => {
    expect(renderSitemap(profile, new Date('2026-12-16'))).toContain(
      `<loc>${profile.site.url}/work/veldrune/</loc>`,
    );
  });
});

describe('SEO', () => {
  it('builds a Person JSON-LD with sameAs and knowsAbout', () => {
    const ld = personJsonLd(profile);
    expect(ld['@type']).toBe('Person');
    expect(ld.name).toBe(profile.person.name);
    expect(ld.jobTitle).toBe(profile.person.title);
    expect(ld.url).toBe(`${profile.site.url}/`);
    expect(ld.sameAs).toEqual([profile.person.links.github, profile.person.links.linkedin]);
    expect(ld.knowsAbout).toEqual(profile.focusAreas);
  });

  it('cannot break out of the JSON-LD script tag', () => {
    const out = safeJson({ x: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(JSON.parse(out)).toEqual({ x: '</script><script>alert(1)</script>' });
  });

  it('emits title, description, canonical, OG and Twitter tags', () => {
    const head = renderHead(profile).value;
    expect(head).toContain(`<title>${profile.site.title}</title>`);
    expect(head).toContain('name="description"');
    expect(head).toContain(`<link rel="canonical" href="${profile.site.url}/" />`);
    for (const tag of ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card']) {
      expect(head).toContain(tag);
    }
    expect(head).toContain(`${profile.site.url}/og-image.png`);
  });

  it('generates robots.txt and sitemap.xml', () => {
    expect(renderRobots(profile)).toContain(`Sitemap: ${profile.site.url}/sitemap.xml`);
    const sitemap = renderSitemap(profile, new Date('2026-01-02T00:00:00Z'));
    expect(sitemap).toContain(`<loc>${profile.site.url}/</loc>`);
    expect(sitemap).toContain('<lastmod>2026-01-02</lastmod>');
  });
});

describe('hero visual', () => {
  it('defaults to a decorative code card built from profile facts', () => {
    const doc = parse(renderBody(profile, prod).value);
    const card = doc.querySelector('.hero__art');
    expect(card?.getAttribute('aria-hidden')).toBe('true');
    expect(card?.textContent).toContain(profile.person.name);
    expect(card?.textContent).not.toContain('TODO');
  });
});

describe('brand logo', () => {
  const doc = parse(renderBody(profile, prod).value);

  it('puts a decorative logo medallion in a labelled home link', () => {
    const link = doc.querySelector('a.brand');
    expect(link?.getAttribute('aria-label')).toContain(profile.person.name);
    const img = link?.querySelector('.brand__medallion img');
    expect(img?.getAttribute('alt')).toBe('');
    // Display size, not the artwork's full size, with the artwork's aspect ratio.
    const w = Number(img?.getAttribute('width'));
    const h = Number(img?.getAttribute('height'));
    expect(w).toBeLessThanOrEqual(128);
    expect(h / w).toBeCloseTo(profile.brand.logo.height / profile.brand.logo.width, 1);
    expect(img?.getAttribute('srcset')).toMatch(/96w.*192w.*256w/);
    expect(img?.getAttribute('sizes')).toBeTruthy();
  });

  it('gives screen readers a stable copy of animated figures', () => {
    const counter = doc.querySelector('[data-count]');
    expect(counter?.getAttribute('aria-hidden')).toBe('true');
    expect(counter?.nextElementSibling?.classList.contains('sr-only')).toBe(true);
    expect(counter?.nextElementSibling?.textContent).toBe(`${counter?.textContent}+`);
    expect(counter?.classList.contains('cred__value--plus')).toBe(true);
  });

  it('serves the hero logo to desktop only, with dimensions and real alt text', () => {
    const doc = parse(
      renderBody({ ...profile, hero: { ...profile.hero, visual: 'logo' } }, prod).value,
    );
    const source = doc.querySelector('.hero__art source');
    expect(source?.getAttribute('media')).toBe('(min-width: 1024px)');
    expect(source?.getAttribute('srcset')).toMatch(/480w.*720w.*1040w/);
    const img = doc.querySelector('.hero__art img');
    expect(img?.getAttribute('src')).toMatch(/^data:image\/gif/);
    expect(img?.getAttribute('alt')).toBe(profile.brand.logo.alt);
    expect(img?.getAttribute('width')).toBe(String(profile.brand.logo.width));
    expect(img?.getAttribute('height')).toBe(String(profile.brand.logo.height));
  });

  it('lists srcset candidates in ascending width order', () => {
    expect(
      srcsetOf({
        src: '/b.webp',
        srcset: { 800: '/b.webp', 200: '/a.webp' },
        alt: 'x',
        width: 1,
        height: 1,
      }),
    ).toBe('/a.webp 200w, /b.webp 800w');
  });
});

describe('optional credibility fields', () => {
  it('leaves out the résumé link and shipped stat when they are omitted', () => {
    const links = { ...profile.person.links };
    delete links.resume;
    const without: Profile = { ...profile, person: { ...profile.person, links } };
    const markup = renderBody(without, dev).value;
    expect(profile.credibility.shippedProjects).toBeUndefined();
    expect(markup).not.toContain('Résumé');
    expect(markup).not.toContain('Projects shipped');
  });
});

describe('dragons', () => {
  const doc = parse(renderBody(profile, prod).value);

  it('perches a decorative dragon on every project card, alternating corners', () => {
    const cards = [...doc.querySelectorAll('.card')];
    expect(cards.length).toBeGreaterThan(0);
    cards.forEach((card, i) => {
      const perch = card.querySelector('svg.perch');
      expect(perch?.getAttribute('aria-hidden')).toBe('true');
      expect(perch?.getAttribute('focusable')).toBe('false');
      expect(perch?.classList.contains(i % 2 === 0 ? 'perch--left' : 'perch--right')).toBe(true);
    });
  });

  it('renders the approach as a circuit pipeline with a dragon on every step', () => {
    const pipeline = doc.querySelector('#approach [data-pipeline]');
    expect(pipeline?.querySelector('.pipeline__bus')?.getAttribute('aria-hidden')).toBe('true');
    const steps = [...(pipeline?.querySelectorAll('ol.steps > li.step') ?? [])];
    expect(steps).toHaveLength(profile.approach.steps.length);
    steps.forEach((step, i) => {
      expect(step.querySelector('.step__node')?.getAttribute('aria-hidden')).toBe('true');
      expect(step.querySelector('.step__card .emblem')?.getAttribute('aria-hidden')).toBe('true');
      expect(step.querySelector('.step__card > .step__circuit')?.getAttribute('aria-hidden')).toBe(
        'true',
      );
      expect(step.querySelector('.step__title')?.textContent).toBe(
        profile.approach.steps[i]?.title,
      );
      // Outer corners on wide screens: odd steps sit left of the bus, even steps right.
      const perch = step.querySelector('.step__card[data-perch] > svg.perch');
      expect(perch?.getAttribute('aria-hidden')).toBe('true');
      expect(perch?.classList.contains(i % 2 === 0 ? 'perch--left' : 'perch--right')).toBe(true);
    });
  });

  it('lays capability cards out as a bento, each with a decorative circuit emblem', () => {
    const cards = [...doc.querySelectorAll('#capabilities .pillar')];
    expect(cards).toHaveLength(profile.capabilities.items.length);
    // Wide and narrow alternate: 7 + 5, then 5 + 7.
    expect(cards.map((c) => (c.classList.contains('pillar--wide') ? 'W' : 'N')).join('')).toBe(
      'WNNW',
    );
    for (const card of cards) {
      const svg = card.querySelector('.pillar__emblem svg.emblem');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.querySelectorAll('.em-pad').length).toBeGreaterThan(0);
    }
  });

  it('runs the capability cards on a decorative circuit board', () => {
    const board = doc.querySelector('#capabilities [data-board]');
    expect(board?.querySelector(':scope > svg.board__bus')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(board?.querySelectorAll(':scope > ul.pillars > li.pillar')).toHaveLength(
      profile.capabilities.items.length,
    );
  });

  it('perches a decorative dragon on every capability card, alternating corners', () => {
    const pillars = [...doc.querySelectorAll('.pillar')];
    expect(pillars.length).toBe(profile.capabilities.items.length);
    pillars.forEach((pillar, i) => {
      const perch = pillar.querySelector('svg.perch');
      expect(perch?.getAttribute('aria-hidden')).toBe('true');
      expect(perch?.classList.contains(i % 2 === 0 ? 'perch--left' : 'perch--right')).toBe(true);
    });
  });

  it('gives every dragon gradient a unique id', () => {
    const ids = [...doc.querySelectorAll('svg linearGradient')].map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders a decorative page loader first: the logo struck on a two-faced coin', () => {
    const loader = doc.body.firstElementChild;
    expect(loader?.matches('.loader[data-loader]')).toBe(true);
    expect(loader?.getAttribute('aria-hidden')).toBe('true');
    expect(loader?.querySelectorAll('.coin--loader .coin__face')).toHaveLength(2);
    // Both faces carry the header logo, decorative.
    const logos = loader?.querySelectorAll('.coin__face img.coin__logo');
    expect(logos).toHaveLength(2);
    for (const img of logos ?? []) expect(img.getAttribute('alt')).toBe('');
    expect(loader?.querySelector('a, button, [tabindex]')).toBeNull();
  });

  it('renders a labelled back-to-top link that works without JS', () => {
    const link = doc.querySelector<HTMLAnchorElement>('a.to-top');
    expect(link?.getAttribute('href')).toBe('#top');
    expect(link?.textContent?.trim()).toBe('Back to top');
    const chip = link?.querySelector('svg.to-top__chip');
    expect(chip?.getAttribute('aria-hidden')).toBe('true');
    expect(chip?.querySelector('.to-top__progress')?.getAttribute('pathLength')).toBe('100');
    expect(chip?.querySelectorAll('.to-top__pins line')).toHaveLength(12);
    expect(doc.getElementById('top')).not.toBeNull();
  });
});

describe('site base path', () => {
  const sub = { ...profile, site: { ...profile.site, url: 'https://example.github.io/Repo' } };
  const root = { ...profile, site: { ...profile.site, url: 'https://example.com' } };

  it('derives the Vite base from the path in site.url', () => {
    expect(basePath('https://example.github.io/Repo')).toBe('/Repo/');
    expect(basePath('https://example.com')).toBe('/');
  });

  it('keeps sub-paths when making absolute URLs', () => {
    expect(absoluteUrl(sub, '/og-image.png')).toBe('https://example.github.io/Repo/og-image.png');
    expect(absoluteUrl(root, '/og-image.png')).toBe('https://example.com/og-image.png');
    expect(renderRobots(sub)).toContain('Sitemap: https://example.github.io/Repo/sitemap.xml');
  });
});

describe('circuit theme', () => {
  const doc = parse(renderBody(profile, prod).value);

  it('puts a decorative circuit field behind every section and the footer', () => {
    for (const host of doc.querySelectorAll('section.section, footer.site-footer')) {
      const field = host.querySelector(':scope > .circuit-field');
      expect(field?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('adds a hidden nav rail and a progress spark', () => {
    expect(doc.querySelector('.site-nav > .site-nav__rail')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(doc.querySelector('.scroll-progress .scroll-progress__spark')).not.toBeNull();
    // The rail sits outside the list, which keeps only <li> children.
    for (const child of doc.querySelectorAll('#primary-menu > *')) {
      expect(child.tagName).toBe('LI');
    }
  });

  it('announces new-tab links in the footer too', () => {
    const footer = doc.querySelector('footer.site-footer');
    for (const href of [profile.person.links.github, profile.person.links.linkedin]) {
      const link = footer?.querySelector(`a[href="${href}"]`);
      expect(link?.getAttribute('target')).toBe('_blank');
      expect(link?.querySelector('.sr-only')?.textContent).toBe('(opens in a new tab)');
    }
  });

  it("signs the footer as The Dragon's Hoard, with decorative board details", () => {
    const footer = doc.querySelector('footer.site-footer');
    expect(footer?.querySelector('.site-footer__name')?.textContent).toBe("The Dragon's Hoard");
    expect(footer?.querySelector(':scope > .site-footer__edge')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(footer?.querySelector('.site-footer__mark img')?.getAttribute('alt')).toBe('');
  });

  it('links Veldrune to the live app, announcing the new tab in both places', () => {
    const links = [
      ...doc.querySelectorAll<HTMLAnchorElement>('a[href="https://www.veldruneapp.com"]'),
    ];
    expect(links).toHaveLength(2); // the card and its case-study dialog
    for (const link of links) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.querySelector('.sr-only')?.textContent).toBe('(opens in a new tab)');
    }
  });

  it('gives project cards and the email card a hidden current ring', () => {
    const hosts = doc.querySelectorAll(
      '.card.current-host, .email-card.current-host, .status.current-host',
    );
    expect(hosts.length).toBe(doc.querySelectorAll('article.card').length + 2);
    for (const host of hosts) {
      expect(host.querySelector(':scope > .current-ring')?.getAttribute('aria-hidden')).toBe(
        'true',
      );
    }
  });
});
