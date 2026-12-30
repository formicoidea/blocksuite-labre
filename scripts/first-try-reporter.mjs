/**
 * Vitest reporter: how the FIRST attempt of every test went, before `--retry`
 * turns a failure into a pass. It only measures: it writes a JSON record in
 * `test-results/first-try/`, never touches the exit code and changes no retry
 * count. `first-try-report.mjs` reads the records back
 * (docs/contribute/04-testing.md, "First try").
 *
 *     vitest run --retry=2 --reporter=default --reporter=./scripts/first-try-reporter.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, loadavg } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ERROR_TYPES = new Set([
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'AssertionError',
  'ReferenceError',
]);

/** Which suite, commit and workflow pass this process measures. */
export function runContext(env = process.env) {
  let head;
  try {
    head = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).pull_request
      ?.head.sha;
  } catch {
    // Not a GitHub event: `GITHUB_SHA`, or a local run.
  }
  return {
    version: 1,
    suite: env.GITHUB_JOB || 'local',
    // On a pull request `GITHUB_SHA` is the merge commit GitHub made for the
    // run; the commit somebody can look up is the head of the branch.
    commit: head || env.GITHUB_SHA || 'local',
    testedCommit: env.GITHUB_SHA || 'local',
    runId: env.GITHUB_RUN_ID || 'local',
    // Above 1, somebody re-ran the job: not a retry inside the test run.
    runAttempt: Number(env.GITHUB_RUN_ATTEMPT) || 1,
  };
}

export function writeRecord(dir, record) {
  const { suite, runId, runAttempt, session } = record;
  const name = [suite, runId, runAttempt, session?.replace('/', 'of')]
    .filter(Boolean)
    .join('-');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.json`), JSON.stringify(record, null, 2));
}

/**
 * - `firstTry`: every attempt passed
 * - `recovered`: an attempt failed, a retry passed
 * - `failed`: still failing after the last retry
 * - `skipped`: never ran
 * - `noVerdict`: started or failed, then neither passed nor failed (crashed
 *   page, interrupted run, `skip()` called by a retry)
 */
function outcomeOf(state, attempts) {
  const failedOnce = attempts.some(attempt => attempt.state === 'failed');
  if (state === 'failed') return 'failed';
  if (state === 'passed') return failedOnce ? 'recovered' : 'firstTry';
  return state === 'skipped' && !failedOnce ? 'skipped' : 'noVerdict';
}

export default class FirstTryReporter {
  constructor({ dir = join(ROOT, 'test-results/first-try') } = {}) {
    this.dir = resolve(dir);
  }

  onInit(vitest) {
    this.vitest = vitest;
    this.started = Date.now();
    const { shard } = vitest.config;
    this.record = {
      ...runContext(),
      session: shard ? `${shard.index}/${shard.count}` : null,
      startedAt: new Date(this.started).toISOString(),
      // Replaced at the end; stays when the process is killed on the way.
      status: 'interrupted',
    };
    this.save();
  }

  onTestRunEnd(modules, unhandledErrors, reason) {
    try {
      this.measure(modules, unhandledErrors, reason);
    } catch (error) {
      this.vitest.logger.warn(`first-try: no measure, ${error}`);
      return;
    }
    this.save();
  }

  // An error thrown by a reporter fails the whole run: a measure must not.
  save() {
    try {
      writeRecord(this.dir, this.record);
    } catch (error) {
      this.vitest.logger.warn(`first-try: record not written, ${error}`);
    }
  }

  measure(modules, unhandledErrors, reason) {
    const counts = {
      tests: 0,
      executed: 0,
      firstTry: 0,
      initialFailures: 0,
      recovered: 0,
      failed: 0,
      skipped: 0,
      noVerdict: 0,
      attempts: 0,
      retries: 0,
    };
    const tests = [];
    const outside = unhandledErrors.map(error => ({
      where: 'unhandled error',
      diagnostic: this.diagnose([error]),
    }));

    for (const module of modules) {
      const { project } = module;
      const file = relative(ROOT, module.moduleId).replaceAll('\\', '/');
      // A file that does not load or a `beforeAll` that throws fails the run
      // without failing one test.
      for (const suite of [module, ...module.children.allSuites()]) {
        const errors = suite.errors();
        if (errors.length === 0) continue;
        outside.push({
          where: [file, suite.fullName].filter(Boolean).join(' > '),
          diagnostic: this.diagnose(errors, project),
        });
      }

      for (const test of module.children.allTests()) {
        const attempts = test.attempts();
        const { state, errors } = test.result();
        const outcome = outcomeOf(state, attempts);
        const failure = attempts.find(attempt => attempt.state === 'failed');
        const ran = attempts.filter(attempt => attempt.state !== 'skipped');

        counts.tests++;
        counts[outcome]++;
        counts.attempts += ran.length;
        counts.retries += ran.filter(attempt => attempt.retryIndex > 0).length;
        if (ran.length > 0 || state === 'failed') counts.executed++;
        if (failure || state === 'failed') counts.initialFailures++;
        if (outcome === 'firstTry') continue;

        tests.push({
          outcome,
          project: project.name,
          file,
          name: test.fullName,
          attempts: attempts.map(({ state, duration }) => ({
            state,
            durationMs: Math.round(duration),
          })),
          // The first failing attempt, not the last: a retry often fails (or
          // passes) for another reason.
          diagnostic: this.diagnose(failure?.errors ?? errors, project),
        });
      }
    }

    Object.assign(this.record, {
      status:
        reason === 'passed' &&
        unhandledErrors.length > 0 &&
        !this.vitest.config.dangerouslyIgnoreUnhandledErrors
          ? 'failed'
          : reason,
      durationMs: Date.now() - this.started,
      machine: { cpus: cpus().length, loadAverage: loadavg() },
      counts,
      tests,
      outside,
    });
    this.vitest.logger.log(
      `First try: ${counts.firstTry} of ${counts.executed} tests run, ` +
        `${counts.recovered} recovered by a retry, ${counts.failed} still failing, ` +
        `${counts.skipped} skipped`
    );
  }

  // Only a known error type and a source location may reach a public artifact.
  // Vitest's message, code frame and diff can contain arbitrary runtime values.
  diagnose(errors, project) {
    if (!errors?.length) return undefined;
    const [error] = errors;
    const type = ERROR_TYPES.has(error?.name) ? error.name : 'Error';
    const { nearest } = this.vitest.logger.formatError(error, { project });
    if (!nearest?.file || !Number.isInteger(nearest.line)) return type;
    const path = relative(this.vitest.config.root, nearest.file).replaceAll(
      '\\',
      '/'
    );
    if (isAbsolute(path) || path.startsWith('../') || !/^[\w./@-]+$/.test(path))
      return type;
    return `${type} at ${path}:${nearest.line}`;
  }
}
