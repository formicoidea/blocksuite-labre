// @vitest-environment node
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterAll, beforeAll, describe, expect, test } from 'vitest';

/**
 * CI retries a failing test, and a test that passed on its second attempt read
 * as a plain success: on PR #932 the unit job showed 12443 passes while one of
 * them had failed first (issue #933), and the first error was lost.
 *
 * This runs the real Vitest on a small suite whose outcomes are known, with
 * the reporter CI uses, and holds three things: each outcome is counted once,
 * the diagnostic kept is the first attempt's, and the exit code stays Vitest's: 0
 * when the retries end green, 1 when a test still fails.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPTS = join(HERE, '..', '..', '..', '..', '..', 'scripts');
const VITEST = join(
  dirname(createRequire(import.meta.url).resolve('vitest/package.json')),
  'vitest.mjs'
);
const REPORTER = pathToFileURL(join(SCRIPTS, 'first-try-reporter.mjs')).href;

const RECOVERED = `
  test('passes at once', () => {});
  let attempt = 0;
  test('passes on the second attempt', () => {
    attempt++;
    if (attempt === 1) throw new Error('first diagnostic');
  });
  test.skip('is skipped', () => {});
  test('skips itself', ctx => ctx.skip());
  test.fails('fails as declared', () => { throw new Error('declared'); });
`;
const PERSISTENT = `
  let attempt = 0;
  test('never passes', () => {
    attempt++;
    if (attempt === 1) throw new RangeError('failure number 1');
    throw new TypeError('failure number ' + attempt);
  });
  let late = 0;
  test('gives up on a retry', ctx => {
    late++;
    if (late === 1) throw new Error('before giving up');
    ctx.skip();
  });
  describe('a suite whose hook throws', () => {
    beforeAll(() => { throw new Error('hook diagnostic'); });
    test('never starts', () => {});
  });
`;

const work = mkdtempSync(join(tmpdir(), 'first-try-'));

function run(args: string[], env: Record<string, string>) {
  // Without the GitHub and Vitest variables of the run this spec is part of:
  // the fixture must not write into the real job summary.
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !/^(GITHUB_|VITEST|NODE_OPTIONS$|NODE_ENV$)/.test(name)
    )
  );
  const { status, stdout, stderr } = spawnSync(process.execPath, args, {
    cwd: work,
    encoding: 'utf8',
    env: { ...inherited, ...env },
  });
  return { status, output: stdout + stderr };
}

function runSuite(
  name: string,
  source: string,
  env: Record<string, string> = {}
) {
  const root = join(work, name);
  const dir = join(root, 'records');
  mkdirSync(root);
  writeFileSync(join(root, 'package.json'), '{}');
  writeFileSync(join(root, 'sample.test.js'), source);
  const reporters = ['default', [REPORTER, { dir }]];
  const config = { test: { globals: true, maxWorkers: 1, reporters } };
  writeFileSync(
    join(root, 'vitest.config.mjs'),
    `export default ${JSON.stringify(config)}`
  );
  const { status } = run([VITEST, 'run', `--root=${root}`, '--retry=2'], env);
  const [file] = readdirSync(dir);
  const record = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  return { status, record };
}

const report = (dir: string, env: Record<string, string> = {}) =>
  run([join(SCRIPTS, 'first-try-report.mjs'), dir], env);

afterAll(() => rmSync(work, { recursive: true, force: true }));

describe('the first try of a test run', () => {
  let green: ReturnType<typeof runSuite>;
  let red: ReturnType<typeof runSuite>;

  beforeAll(() => {
    const event = join(work, 'event.json');
    writeFileSync(event, '{"pull_request":{"head":{"sha":"headsha"}}}');
    green = runSuite('green', RECOVERED, {
      GITHUB_JOB: 'unit-test',
      GITHUB_SHA: 'mergesha',
      GITHUB_EVENT_PATH: event,
      GITHUB_RUN_ID: '7',
      GITHUB_RUN_ATTEMPT: '2',
    });
    red = runSuite('red', PERSISTENT);
    // Two cold starts of Vitest, on a runner busy with the other projects.
  }, 120_000);

  test('a retry that passes is a pass and an initial failure', () => {
    expect(green.record.counts).toEqual({
      tests: 5,
      executed: 3,
      firstTry: 2,
      initialFailures: 1,
      recovered: 1,
      failed: 0,
      skipped: 2,
      noVerdict: 0,
      attempts: 4,
      retries: 1,
    });
    const recovered = green.record.tests.find(
      (t: { outcome: string }) => t.outcome === 'recovered'
    );
    expect(recovered.name).toBe('passes on the second attempt');
    expect(recovered.attempts.map((a: { state: string }) => a.state)).toEqual([
      'failed',
      'passed',
    ]);
    expect(JSON.stringify(green.record)).not.toContain('first diagnostic');
    // The line that threw, which the duration of the test never told.
    expect(recovered.diagnostic).toContain('sample.test.js:6');
  });

  test('a persistent failure keeps the error of its first attempt', () => {
    expect(red.record.counts).toEqual({
      tests: 3,
      executed: 2,
      firstTry: 0,
      initialFailures: 2,
      recovered: 0,
      failed: 1,
      skipped: 1,
      noVerdict: 1,
      attempts: 4,
      retries: 2,
    });
    const failed = red.record.tests.find(
      (t: { outcome: string }) => t.outcome === 'failed'
    );
    expect(failed.attempts).toHaveLength(3);
    expect(failed.diagnostic).toContain('RangeError');
    expect(JSON.stringify(red.record)).not.toContain('failure number');
  });

  test('a hook that throws is reported outside the tests', () => {
    expect(red.record.outside).toHaveLength(1);
    expect(red.record.outside[0].where).toContain('a suite whose hook throws');
    expect(red.record.outside[0].diagnostic).toContain('Error');
    expect(JSON.stringify(red.record)).not.toContain('hook diagnostic');
  });

  test('an unhandled rejection fails the run even when all tests passed', () => {
    const result = runSuite(
      'unhandled',
      `
      test('passes before the rejection', async () => {
        void Promise.reject(new Error('private fixture value'));
        await new Promise(resolve => setTimeout(resolve, 30));
      });
    `
    );
    expect(result.status).toBe(1);
    expect(result.record.counts.firstTry).toBe(1);
    expect(result.record.status).toBe('failed');
    expect(result.record.outside[0].where).toBe('unhandled error');
    expect(JSON.stringify(result.record)).not.toContain(
      'private fixture value'
    );
    expect(report(join(work, 'unhandled', 'records')).output).not.toContain(
      'private fixture value'
    );
  }, 120_000);

  test('the exit code follows the last attempt, not the first', () => {
    expect([green.status, red.status]).toEqual([0, 1]);
    expect([green.record.status, red.record.status]).toEqual([
      'passed',
      'failed',
    ]);
  });

  test('the record names the suite, the commit and the workflow attempt', () => {
    expect(green.record).toMatchObject({
      suite: 'unit-test',
      commit: 'headsha',
      testedCommit: 'mergesha',
      runId: '7',
      runAttempt: 2,
    });
    expect(green.record.durationMs).toBeGreaterThan(0);
  });

  test('the report keeps a re-run of the job apart from the retries', () => {
    const dir = join(work, 'history');
    mkdirSync(dir);
    const save = (name: string, changes: object) =>
      writeFileSync(
        join(dir, `${name}.json`),
        JSON.stringify({ ...green.record, ...changes })
      );
    const session = (n: number) => ({
      suite: 'integration-test',
      runId: '9',
      session: `${n}/2`,
      durationMs: 4000,
    });
    save('a', { runId: '7', runAttempt: 1, commit: 'aaa', durationMs: 1000 });
    save('b', { runId: '8', runAttempt: 1, commit: 'bbb', durationMs: 3000 });
    save('c', { runId: '8', runAttempt: 2, commit: 'bbb', durationMs: 9000 });
    save('d', session(1));
    const partial = report(dir).output;
    expect(partial).toMatch(
      /\| unit-test \| first \| 2 \| 2 \| 0 \| 2\.0 s \|/
    );
    expect(partial).toContain(
      '| unit-test | re-run | 1 | 1 | 0 | 9.0 s | 66.66 % |'
    );
    expect(partial).toContain(
      '| integration-test | re-run | 0 | 0 | 1 | - | - |'
    );
    // An initial failure seen by an incomplete execution still happened.
    expect(partial).toContain(
      'passes on the second attempt | 4 | 3 | 4 | 0 | to assign |'
    );

    // Two browser sessions make one execution of the integration suite.
    save('e', session(2));
    expect(report(dir).output).toContain(
      '| integration-test | re-run | 1 | 1 | 0 | 8.0 s | 66.66 % |'
    );
  });

  test('missing output after the test step is never a skipped job or a pass', () => {
    const { output } = report(join(work, 'missing-record'), {
      GITHUB_JOB: 'unit-test',
      TEST_STEP_OUTCOME: 'success',
    });
    expect(output).toContain('| unmeasured |');
    expect(output).not.toContain('| not-started |');
    expect(output).not.toContain('| passed |');
  });

  test('an interrupted case without a failed attempt is not a recurring failure', () => {
    const dir = join(work, 'interrupted');
    mkdirSync(dir);
    for (const runId of ['1', '2']) {
      writeFileSync(
        join(dir, runId + '.json'),
        JSON.stringify({
          ...green.record,
          runId,
          tests: [
            {
              name: 'unfinished',
              file: 'sample.test.js',
              outcome: 'noVerdict',
              attempts: [],
            },
          ],
        })
      );
    }
    const { status, output } = report(dir);
    expect(status).toBe(0);
    expect(output).toContain('unfinished');
    expect(output).not.toContain('## Recurring');
  });

  test('a browser startup failure cannot lower the median execution time', () => {
    const dir = join(work, 'connection-timeout');
    mkdirSync(dir);
    const record = { ...green.record, runAttempt: 1, durationMs: 120000 };
    writeFileSync(join(dir, 'ok.json'), JSON.stringify(record));
    writeFileSync(
      join(dir, 'timeout.json'),
      JSON.stringify({
        ...record,
        runId: 'other',
        status: 'failed',
        counts: { executed: 0 },
        durationMs: 60000,
        tests: [],
        outside: [{ where: 'browser', diagnostic: 'connect timeout' }],
      })
    );
    const { status, output } = report(dir);
    expect(status).toBe(0);
    expect(output).toContain('| failed-before-tests |');
    expect(output).toContain('connect timeout');
    expect(output).toContain('| unit-test | first | 1 | 1 | 1 | 120.0 s |');
  });

  test('a job that stopped before the tests is an environment error', () => {
    const dir = join(work, 'empty');
    const { status, output } = report(dir, {
      GITHUB_JOB: 'unit-test',
      TEST_STEP_OUTCOME: 'skipped',
    });
    expect(status).toBe(0);
    expect(output).toContain('| not-started |');
    expect(output).toContain('An environment error, not a test failure');
  });
});
