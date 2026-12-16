import { isTodo, type Profile, type ResponsiveImage, type Stat } from './types.ts';

export interface TodoEntry {
  /** Dotted path into the profile, e.g. `work.projects[1].role`. */
  path: string;
  note: string;
}

export interface LoadedProfile {
  profile: Profile;
  todos: TodoEntry[];
}

export class ProfileError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`Invalid profile content:\n  - ${problems.join('\n  - ')}`);
    this.name = 'ProfileError';
    this.problems = problems;
  }
}

/** Walk any value and list every `todo()` placeholder with its path. */
export function collectTodos(value: unknown, path = ''): TodoEntry[] {
  if (isTodo(value)) return [{ path: path || '(root)', note: value.note }];
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => collectTodos(item, `${path}[${i}]`));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, child]) =>
      collectTodos(child, path ? `${path}.${key}` : key),
    );
  }
  return [];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

function isAbsoluteUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Accept absolute http(s) URLs or root-relative paths (`/resume.pdf`). */
function isLink(value: string): boolean {
  return isAbsoluteUrl(value) || (value.startsWith('/') && !value.startsWith('//'));
}

function validateImage(img: ResponsiveImage, at: string): string[] {
  const problems: string[] = [];
  if (!img.alt.trim()) problems.push(`${at}.alt must describe the image`);
  if (!(img.width > 0 && img.height > 0)) problems.push(`${at} needs positive width and height`);
  if (!isLink(img.src)) problems.push(`${at}.src must be a URL or a path starting with /`);
  if (Object.keys(img.srcset).length === 0) problems.push(`${at}.srcset needs at least one size`);
  return problems;
}

function validateStat(stat: Stat, at: string): string[] {
  const problems: string[] = [];
  if (!Number.isInteger(stat.value) || stat.value < 0) {
    problems.push(`${at}.value must be a non-negative whole number`);
  }
  if (!/^[a-z][a-zA-Z0-9]*$/.test(stat.key)) problems.push(`${at}.key must be a plain identifier`);
  return problems;
}

/** Return a list of human-readable problems; empty means valid. */
export function validateProfile(p: Profile): string[] {
  const problems: string[] = [];
  const required = (value: string, path: string) => {
    if (!value.trim()) problems.push(`${path} must not be empty`);
  };

  if (!isAbsoluteUrl(p.site.url)) problems.push('site.url must be an absolute http(s) URL');
  if (p.site.url.endsWith('/')) problems.push('site.url must not end with a slash');
  required(p.site.title, 'site.title');
  required(p.site.description, 'site.description');
  if (p.site.description.length > 170) {
    problems.push('site.description should be 170 characters or fewer for search snippets');
  }

  required(p.person.name, 'person.name');
  required(p.person.title, 'person.title');
  if (!isEmail(p.person.email)) problems.push('person.email is not a valid email address');
  if (!isAbsoluteUrl(p.person.links.github)) problems.push('person.links.github must be a URL');
  if (!isAbsoluteUrl(p.person.links.linkedin)) problems.push('person.links.linkedin must be a URL');
  const resume = p.person.links.resume;
  if (resume !== undefined && !isTodo(resume) && !isLink(resume)) {
    problems.push('person.links.resume must be a URL or a path starting with /');
  }

  if (p.hero.builds.length < 3 || p.hero.builds.length > 4) {
    problems.push('hero.builds should have 3 or 4 entries');
  }

  p.credibility.stats.forEach((stat, i) => {
    problems.push(...validateStat(stat, `credibility.stats[${i}]`));
  });
  const shipped = p.credibility.shippedProjects;
  if (shipped !== undefined && !isTodo(shipped) && (!Number.isInteger(shipped) || shipped < 0)) {
    problems.push('credibility.shippedProjects must be a non-negative whole number');
  }

  const ids = new Set<string>();
  problems.push(...validateImage(p.brand.logo, 'brand.logo'));

  p.work.projects.forEach((project, i) => {
    const at = `work.projects[${i}]`;
    if (!ID_RE.test(project.id)) problems.push(`${at}.id must be kebab-case (a-z, 0-9, -)`);
    if (ids.has(project.id)) problems.push(`${at}.id "${project.id}" is used more than once`);
    ids.add(project.id);
    required(project.title, `${at}.title`);
    required(project.summary, `${at}.summary`);
    if (!['shipped', 'in-progress', 'concept'].includes(project.status)) {
      problems.push(`${at}.status must be shipped, in-progress, or concept`);
    }
    if (project.link && !isLink(project.link.href)) {
      problems.push(`${at}.link.href must be a URL or a path starting with /`);
    }
    if (project.image) problems.push(...validateImage(project.image, `${at}.image`));
    project.gallery?.forEach((shot, j) => {
      problems.push(...validateImage(shot, `${at}.gallery[${j}]`));
      required(shot.caption, `${at}.gallery[${j}].caption`);
    });
    if (project.caseStudy) {
      const cs = project.caseStudy;
      required(cs.description, `${at}.caseStudy.description`);
      if (cs.description.length > 170) {
        problems.push(`${at}.caseStudy.description should be 170 characters or fewer`);
      }
      cs.figures.forEach((stat, j) => {
        problems.push(...validateStat(stat, `${at}.caseStudy.figures[${j}]`));
      });
    }
  });

  required(p.resume.summary, 'resume.summary');
  if (!/^[\w.-]+\.pdf$/.test(p.resume.pdfName)) {
    problems.push('resume.pdfName must be a plain file name ending in .pdf');
  }

  if (p.work.span.length < 2 || p.work.span.length > 6) {
    problems.push('work.span should have 2 to 6 layers');
  }

  const pillars = p.capabilities.items.length;
  if (pillars < 3 || pillars > 5) problems.push('capabilities.items should have 3 to 5 entries');
  if (p.approach.steps.length === 0) problems.push('approach.steps must not be empty');

  return problems;
}

/** Validate the profile and report its placeholders. Throws on invalid content. */
export function loadProfile(profile: Profile): LoadedProfile {
  const problems = validateProfile(profile);
  if (problems.length > 0) throw new ProfileError(problems);
  return { profile, todos: collectTodos(profile) };
}
