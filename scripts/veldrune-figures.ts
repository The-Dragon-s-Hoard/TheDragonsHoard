/**
 * Measures the Veldrune repository and records the figures the site quotes, in
 * src/content/veldrune-figures.json (committed). Runs before every build (`prebuild`).
 *
 * Source, in order:
 *   1. A working copy, the newest source: $VELDRUNE_DIR when set, else ../veldrune next to
 *      this repo.
 *   2. Otherwise a blobless clone (full history, file contents only for the checkout) of
 *      the public GitHub mirror, which can lag behind the working copy.
 *
 * Counts that only grow (commits, tests, test files, migrations) never go down: the larger
 * of the recorded and the measured value is kept, so a lagging mirror cannot undo a newer
 * figure. Exact counts (Edge Functions, feature areas) are replaced only from a working copy.
 * If no source can be read, the recorded figures stay as they are and the build goes on.
 *
 *   node scripts/veldrune-figures.ts
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { VeldruneFigures } from '../src/content/figures.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/content/veldrune-figures.json');
const MIRROR = 'https://github.com/The-Dragon-s-Hoard/veldrune.git';

const git = (dir: string, ...args: string[]) =>
  execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

function dirs(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

/** Every file under `path` whose name passes `keep`, skipping dependency folders. */
function files(path: string, keep: (name: string) => boolean): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true, recursive: true })
    .filter((d) => d.isFile() && keep(d.name))
    .map((d) => join(d.parentPath, d.name))
    .filter((p) => !/[\\/]node_modules[\\/]/.test(p));
}

/** Count `it(` and `test(` calls at the start of a line across the unit-test files. */
function countTests(repo: string): { tests: number; testFiles: number } {
  const isTest = (name: string) => /\.test\.tsx?$/.test(name);
  const all = [
    ...files(join(repo, 'src'), isTest),
    ...files(join(repo, 'supabase/functions'), isTest),
  ];
  const tests = all.reduce(
    (n, f) => n + (readFileSync(f, 'utf8').match(/^\s*(?:it|test)\(/gm)?.length ?? 0),
    0,
  );
  return { tests, testFiles: all.length };
}

function measure(repo: string): Omit<VeldruneFigures, 'measuredAt'> {
  const firstCommit =
    git(repo, 'log', '--max-parents=0', '--format=%cs').split('\n').sort()[0] ?? '';
  return {
    commits: Number(git(repo, 'rev-list', '--count', 'HEAD')),
    firstCommit,
    ...countTests(repo),
    migrations: files(join(repo, 'supabase/migrations'), (n) => n.endsWith('.sql')).length,
    edgeFunctions: dirs(join(repo, 'supabase/functions')).filter(
      (d) => !d.startsWith('_') && d !== 'deno',
    ).length,
    featureAreas: dirs(join(repo, 'src/features')).length,
  };
}

function localRepo(): string | undefined {
  // An empty VELDRUNE_DIR counts as unset.
  let dir = resolve(ROOT, '../veldrune');
  if (process.env.VELDRUNE_DIR) dir = process.env.VELDRUNE_DIR;
  return existsSync(join(dir, '.git')) ? dir : undefined;
}

function cloneMirror(): string | undefined {
  const dir = mkdtempSync(join(tmpdir(), 'veldrune-'));
  try {
    execFileSync('git', ['clone', '--quiet', '--filter=blob:none', MIRROR, dir], {
      stdio: ['ignore', 'ignore', 'pipe'],
      timeout: 120_000,
    });
    return dir;
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    console.warn(
      `veldrune-figures: could not clone the mirror (${(error as Error).message.split('\n')[0]})`,
    );
    return undefined;
  }
}

const recorded = JSON.parse(readFileSync(OUT, 'utf8')) as VeldruneFigures;
const local = localRepo();
const repo = local ?? cloneMirror();

if (!repo) {
  console.warn('veldrune-figures: no source found; keeping the recorded figures.');
} else {
  try {
    const m = measure(repo);
    const grow = (key: 'commits' | 'tests' | 'testFiles' | 'migrations') =>
      Math.max(recorded[key], m[key]);
    const next: VeldruneFigures = {
      measuredAt: recorded.measuredAt,
      commits: grow('commits'),
      firstCommit:
        recorded.firstCommit && recorded.firstCommit < m.firstCommit
          ? recorded.firstCommit
          : m.firstCommit,
      tests: grow('tests'),
      testFiles: grow('testFiles'),
      migrations: grow('migrations'),
      edgeFunctions: local ? m.edgeFunctions : recorded.edgeFunctions,
      featureAreas: local ? m.featureAreas : recorded.featureAreas,
    };
    // `next` carries the recorded date, so this compares the figures alone.
    if (JSON.stringify(next) === JSON.stringify(recorded)) {
      console.log(`veldrune-figures: unchanged (${local ? 'working copy' : 'mirror'}).`);
    } else {
      next.measuredAt = new Date().toISOString().slice(0, 10);
      writeFileSync(OUT, `${JSON.stringify(next, null, 2)}\n`);
      console.log(`veldrune-figures: updated from the ${local ? 'working copy' : 'mirror'}:`, next);
    }
  } catch (error) {
    console.warn(
      `veldrune-figures: could not measure (${(error as Error).message}); keeping the recorded figures.`,
    );
  } finally {
    if (!local) rmSync(repo, { recursive: true, force: true });
  }
}
