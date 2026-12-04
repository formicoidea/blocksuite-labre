import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The library source walker shared by the two translation guards:
 * `manifest.unit.spec.ts` (key exhaustiveness) and `literals.unit.spec.ts`
 * (the literal ratchet). Both need "every shipped `.ts` file under
 * `packages/affine` and `packages/framework`", so it lives here once rather
 * than being copy-pasted between the two specs. The other whole-source guards
 * of `affine/all` (boundaries, parity, design rules) walk it here too.
 *
 * Read the files through `librarySources` / `readSources`, never one
 * `readFileSync` after another (#779). The walk costs ~150 ms; reading ~3k
 * files synchronously cost 5 to 13 s on a Windows worktree, every open paying
 * its own latency and antivirus scan, so thirteen whole-source guards sat on
 * the 10 s default timeout and nine had been given a 90 s ceiling instead of
 * a fix. The same files read concurrently take 0.8 to 2.7 s.
 */

export const HERE = dirname(fileURLToPath(import.meta.url));
// …/packages/affine/all/src/__tests__/translations → repo root is 6 levels up.
export const ROOT = join(HERE, '..', '..', '..', '..', '..', '..');

/** The library source: everything a host can import. */
export const SCAN_DIRS = ['packages/affine', 'packages/framework'];

const SKIP_DIRS = new Set(['node_modules', 'dist', '__tests__']);

/** File-name fragments that mean "not shipped source". */
const SKIP_NAME_PATTERNS = [/\.spec\./, /\.bench\./, /\.stories\./, /\.d\.ts$/];

function isScannableFile(name: string): boolean {
  return (
    name.endsWith('.ts') &&
    !SKIP_NAME_PATTERNS.some(pattern => pattern.test(name))
  );
}

/**
 * Every `.ts` source file under `dir`, recursively, minus tests/benches/
 * stories/declarations and `SKIP_DIRS`. `skipFiles` additionally excludes
 * specific files by path SUFFIX — used by the manifest spec to exclude
 * itself (the manifest must not be allowed to justify its own entries).
 */
export function sourceFiles(
  dir: string,
  skipFiles: ReadonlySet<string> = new Set(),
  out: string[] = []
): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) sourceFiles(path, skipFiles, out);
    } else if (isScannableFile(entry.name)) {
      if (![...skipFiles].some(skip => path.endsWith(skip))) out.push(path);
    }
  }
  return out;
}

/** Every library source file under every `SCAN_DIRS` entry, rooted at `ROOT`. */
export function allSourceFiles(
  skipFiles: ReadonlySet<string> = new Set()
): string[] {
  return SCAN_DIRS.flatMap(dir => sourceFiles(join(ROOT, dir), skipFiles));
}

/** `file` (an absolute path under `ROOT`) as a repo-relative POSIX path. */
export function toRepoRelative(file: string): string {
  return relative(ROOT, file).split(sep).join('/');
}

/** A source file and its text; `path` is absolute, as the walker returns it. */
export interface SourceText {
  path: string;
  text: string;
}

/**
 * Reads in flight at once: enough to overlap the open latency, few enough to
 * stay under a Linux runner's open-file limit (EMFILE).
 */
const READ_BATCH = 256;

/**
 * Each file is read once per test file (Vitest gives each its own module
 * graph): the specs that scan twice, the manifest and the literal ratchet,
 * reuse the first read.
 */
const texts = new Map<string, Promise<string>>();

function textOf(path: string): Promise<string> {
  let text = texts.get(path);
  if (text === undefined) {
    text = readFile(path, 'utf8');
    texts.set(path, text);
  }
  return text;
}

/** The text of every `paths` entry, in order, read concurrently by batches. */
export async function readSources(
  paths: readonly string[]
): Promise<SourceText[]> {
  const read: string[] = [];
  for (let start = 0; start < paths.length; start += READ_BATCH) {
    read.push(
      ...(await Promise.all(paths.slice(start, start + READ_BATCH).map(textOf)))
    );
  }
  return paths.map((path, i) => ({ path, text: read[i]! }));
}

/** `allSourceFiles(skipFiles)`, each file with its text. */
export function librarySources(
  skipFiles: ReadonlySet<string> = new Set()
): Promise<SourceText[]> {
  return readSources(allSourceFiles(skipFiles));
}
