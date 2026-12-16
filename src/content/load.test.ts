import { describe, expect, it } from 'vitest';
import { collectTodos, isEmail, loadProfile, ProfileError, validateProfile } from './load.ts';
import { floorTo, monthYear, moreThan, veldrune } from './figures.ts';
import { profile } from './profile.ts';
import { isTodo, todo, type Profile } from './types.ts';

const clone = (): Profile => structuredClone(profile);

describe('todo()', () => {
  it('creates a recognizable placeholder', () => {
    const t = todo('fill me');
    expect(isTodo(t)).toBe(true);
    expect(t.note).toBe('fill me');
  });

  it('does not treat ordinary values as TODOs', () => {
    for (const value of ['todo', 0, null, undefined, [], {}, { kind: 'todo' }]) {
      expect(isTodo(value)).toBe(false);
    }
  });
});

describe('collectTodos', () => {
  it('reports dotted paths, including array indexes', () => {
    const found = collectTodos({
      a: todo('one'),
      b: { c: [1, todo('two')] },
      d: 'done',
    });
    expect(found).toEqual([
      { path: 'a', note: 'one' },
      { path: 'b.c[1]', note: 'two' },
    ]);
  });

  it('returns nothing for a complete object', () => {
    expect(collectTodos({ a: 1, b: ['x'], c: { d: true } })).toEqual([]);
  });
});

describe('validateProfile', () => {
  it('accepts the shipped profile', () => {
    expect(validateProfile(profile)).toEqual([]);
  });

  it('flags a bad email, relative site URL and trailing slash', () => {
    const p = clone();
    p.person.email = 'not-an-email';
    p.site.url = 'https://example.com/';
    const problems = validateProfile(p);
    expect(problems).toContain('person.email is not a valid email address');
    expect(problems).toContain('site.url must not end with a slash');
  });

  it('flags a gallery screenshot without a caption or alt text', () => {
    const p = clone();
    const [first] = p.work.projects;
    if (!first) throw new Error('fixture needs a project');
    first.gallery = [
      { src: '/a.webp', srcset: { 400: '/a.webp' }, alt: ' ', caption: '', width: 4, height: 3 },
    ];
    const problems = validateProfile(p);
    expect(problems).toContain('work.projects[0].gallery[0].alt must describe the image');
    expect(problems).toContain('work.projects[0].gallery[0].caption must not be empty');
  });

  it('flags duplicate and malformed project ids', () => {
    const p = clone();
    const [first] = p.work.projects;
    if (!first) throw new Error('fixture needs a project');
    p.work.projects.push({ ...first });
    p.work.projects.push({ ...first, id: 'Bad Id' });
    const problems = validateProfile(p);
    expect(problems.some((m) => m.includes('is used more than once'))).toBe(true);
    expect(problems.some((m) => m.includes('must be kebab-case'))).toBe(true);
  });

  it('requires alt text and dimensions on project images', () => {
    const p = clone();
    const first = p.work.projects[0];
    if (!first) throw new Error('fixture needs a project');
    first.image = { src: '/x.webp', srcset: { 400: '/x.webp' }, alt: ' ', width: 0, height: 10 };
    const problems = validateProfile(p);
    expect(problems.some((m) => m.endsWith('.image.alt must describe the image'))).toBe(true);
    expect(problems.some((m) => m.endsWith('.image needs positive width and height'))).toBe(true);
  });

  it('enforces 3–5 capability pillars and 3–4 hero phrases', () => {
    const p = clone();
    p.capabilities.items = p.capabilities.items.slice(0, 2);
    p.hero.builds = ['one'];
    const problems = validateProfile(p);
    expect(problems).toContain('capabilities.items should have 3 to 5 entries');
    expect(problems).toContain('hero.builds should have 3 or 4 entries');
  });

  it('rejects non-integer metrics but allows TODOs', () => {
    const p = clone();
    p.credibility.stats = [{ key: 'commits', label: 'Commits', value: 2.5 }];
    expect(validateProfile(p)).toContain(
      'credibility.stats[0].value must be a non-negative whole number',
    );
    p.credibility.stats = [{ key: 'commits', label: 'Commits', value: 3 }];
    p.credibility.shippedProjects = todo('later');
    expect(validateProfile(p)).toEqual([]);
  });

  it('accepts a root-relative résumé path', () => {
    const p = clone();
    p.person.links.resume = '/resume.pdf';
    expect(validateProfile(p)).toEqual([]);
    p.person.links.resume = 'resume.pdf';
    expect(validateProfile(p)).toContain(
      'person.links.resume must be a URL or a path starting with /',
    );
  });
});

describe('loadProfile', () => {
  it('returns the profile with its TODO list', () => {
    const p = clone();
    p.credibility.education = todo('add later');
    const { profile: loaded, todos } = loadProfile(p);
    expect(loaded).toBe(p);
    expect(todos).toEqual([{ path: 'credibility.education', note: 'add later' }]);
  });

  it('throws a ProfileError listing every problem', () => {
    const p = clone();
    p.person.name = '';
    p.brand.logo.alt = '';
    expect(() => loadProfile(p)).toThrow(ProfileError);
    try {
      loadProfile(p);
    } catch (error) {
      expect((error as ProfileError).problems).toHaveLength(2);
    }
  });
});

describe('isEmail', () => {
  it.each(['a@b.co', ' name.surname+tag@example.org '])('accepts %s', (v) => {
    expect(isEmail(v)).toBe(true);
  });
  it.each(['', 'a@b', 'a b@c.com', '@c.com', 'a@.'])('rejects %s', (v) => {
    expect(isEmail(v)).toBe(false);
  });
});

describe('content honesty', () => {
  it('only states owner-supplied facts as non-TODO credibility values', () => {
    // No years-of-experience figure: only counts that can be checked in the repository.
    expect(profile.credibility.stats.map((s) => s.key)).toEqual(['commits', 'tests']);
    expect(loadProfile(profile).todos).toEqual([]);
    // Not stated until something actually launches.
    expect(profile.credibility.shippedProjects).toBeUndefined();
    // Veldrune is launched (owner-confirmed); nothing else is marked live.
    expect(profile.work.projects.filter((p) => p.status === 'shipped').map((p) => p.id)).toEqual([
      'veldrune',
    ]);
  });
});

describe('Veldrune figures', () => {
  it('rounds down, never up', () => {
    expect(floorTo(366, 50)).toBe(350);
    expect(moreThan(366, 50)).toBe(350);
    // "More than 350" would be false at exactly 350.
    expect(moreThan(350, 50)).toBe(300);
    expect(moreThan(152, 10)).toBe(150);
    expect(monthYear('2026-11-22')).toBe('November 2026');
  });

  it('drives the résumé bullets and period', () => {
    const project = profile.work.projects.find((p) => p.id === 'veldrune');
    const bullets = project?.highlights?.join(' ') ?? '';
    expect(project?.period).toBe(`${monthYear(veldrune.firstCommit)} – present`);
    expect(bullets).toContain(`${veldrune.featureAreas} feature areas`);
    expect(bullets).toContain(`${veldrune.edgeFunctions} Deno Edge Functions`);
    expect(bullets).toContain(`more than ${moreThan(veldrune.tests, 50)} unit tests`);
    expect(bullets).toContain(`more than ${moreThan(veldrune.migrations, 10)} database migrations`);
  });

  it('drives the stats and the case-study copy', () => {
    const stat = (key: string) => profile.credibility.stats.find((s) => s.key === key)?.value;
    expect(stat('commits')).toBe(floorTo(veldrune.commits, 50));
    expect(stat('tests')).toBe(floorTo(veldrune.tests, 50));
    const project = profile.work.projects.find((p) => p.id === 'veldrune');
    expect(project?.summary).toContain(`${veldrune.featureAreas} feature areas`);
    expect(project?.approach).toContain(`${veldrune.edgeFunctions} Edge Functions`);
    expect(project?.outcome).toContain(
      `more than ${moreThan(veldrune.commits, 50)} commits since ${monthYear(veldrune.firstCommit)}`,
    );
    expect(project?.outcome).toContain(`more than ${moreThan(veldrune.tests, 50)} unit tests`);
  });
});
