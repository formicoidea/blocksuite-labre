/**
 * Reads the records of `first-try-reporter.mjs` and prints Markdown:
 *
 *     node scripts/first-try-report.mjs [directory]
 *
 * One pass of the workflow gives its job summary; the artifacts of many give
 * the median duration and the first-try rate per suite, and the tests that
 * failed their first attempt more than once
 * (docs/contribute/04-testing.md, "First try").
 *
 * In a CI job that left no record, it writes one with the status
 * `not-started` if the test step was skipped, `unmeasured` if it ran but
 * left no record. Neither case tells us how many tests passed.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { runContext, writeRecord } from './first-try-reporter.mjs';

// GitHub drops a job summary above 1 MiB; the records keep every diagnostic.
const DETAILS_LIMIT = 50;

const dir = process.argv[2] ?? 'test-results/first-try';
const read = () =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true })
        .filter(file => file.endsWith('.json'))
        .map(file => JSON.parse(readFileSync(join(dir, file), 'utf8')))
    : [];

let records = read();
if (records.length === 0 && process.env.GITHUB_JOB) {
  const skipped = process.env.TEST_STEP_OUTCOME === 'skipped';
  writeRecord(dir, {
    ...runContext(),
    status: skipped ? 'not-started' : 'unmeasured',
  });
  records = read();
}

const groupBy = (items, key) => {
  const groups = new Map();
  for (const item of items) {
    const id = key(item);
    groups.set(id, [...(groups.get(id) ?? []), item]);
  }
  return [...groups.values()];
};
const sum = (items, pick) =>
  items.reduce((total, item) => total + (pick(item) ?? 0), 0);

/** The integration suite writes one record per browser session. */
const executions = groupBy(records, r =>
  [r.suite, r.runId, r.runAttempt, r.commit].join()
).map(sessions => {
  const [first] = sessions;
  const expected = Number(first.session?.split('/')[1] ?? 1);
  const statuses = sessions.map(session => session.status);
  if (sessions.length < expected) statuses.push('interrupted');
  // A browser connection timeout fails Vitest before a single test runs.
  // Keep the failure and its diagnostic, but exclude it from suite timings.
  if (sessions.some(s => s.status === 'failed' && s.counts?.executed === 0)) {
    statuses.push('failed-before-tests');
  }
  const status =
    [
      'not-started',
      'unmeasured',
      'failed-before-tests',
      'interrupted',
      'failed',
    ].find(s => statuses.includes(s)) ?? 'passed';
  return {
    ...first,
    status,
    complete: status === 'passed' || status === 'failed',
    count: name => sum(sessions, session => session.counts?.[name]),
    durationMs: sum(sessions, session => session.durationMs),
    tests: sessions.flatMap(session => session.tests ?? []),
    outside: sessions.flatMap(session => session.outside ?? []),
  };
});
executions.sort(
  (a, b) =>
    a.suite.localeCompare(b.suite) ||
    (a.startedAt ?? '').localeCompare(b.startedAt ?? '')
);

const median = values => {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};
const seconds = ms => `${(ms / 1000).toFixed(1)} s`;
// Floored: 12442 of 12443 must not read as 100 %.
const rate = (part, whole) =>
  whole ? `${(Math.floor((part / whole) * 1e4) / 100).toFixed(2)} %` : '-';
const html = text =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const cell = value =>
  html(String(value)).replaceAll('|', '\\|').replace(/\s+/g, ' ');
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows.map(row => row.map(cell))]
    .map(row => `| ${row.join(' | ')} |`)
    .join('\n');
const nameOf = test =>
  `${test.project ? `[${test.project}] ` : ''}${test.file} > ${test.name}`;

const out = [];
const section = (title, ...body) => out.push(`## ${title}`, ...body);

section(
  'First try',
  executions.length
    ? table(
        [
          'Suite',
          'Commit',
          'Run',
          'Workflow attempt',
          'Status',
          'Tests',
          'Executed',
          'First try',
          'Initial failures',
          'Recovered',
          'Still failing',
          'Skipped',
          'No verdict',
          'Attempts',
          'Retries',
          'Duration',
        ],
        executions.map(e => [
          e.suite,
          e.commit.slice(0, 9),
          e.runId,
          e.runAttempt,
          e.status,
          ...(e.complete
            ? [
                e.count('tests'),
                e.count('executed'),
                `${e.count('firstTry')} (${rate(e.count('firstTry'), e.count('executed'))})`,
                e.count('initialFailures'),
                e.count('recovered'),
                e.count('failed'),
                e.count('skipped'),
                e.count('noVerdict'),
                e.count('attempts'),
                e.count('retries'),
                seconds(e.durationMs),
              ]
            : Array(11).fill('-')),
        ])
      )
    : 'No record.'
);

if (executions.some(e => e.status === 'not-started')) {
  out.push(
    '`not-started`: the job stopped before the tests. An environment error, not a test failure.'
  );
}

if (executions.some(e => e.status === 'unmeasured')) {
  out.push('`unmeasured`: missing reporter output. Check the test step logs.');
}

if (executions.length > 1) {
  section(
    'Per suite',
    'Complete executions only. A re-run of the whole job has its own row: it is neither a first pass of the workflow nor a retry inside the tests.',
    table(
      [
        'Suite',
        'Workflow pass',
        'Executions',
        'Commits',
        'Without a measure',
        'Median duration',
        'First-try rate',
      ],
      groupBy(executions, e => `${e.suite},${e.runAttempt > 1}`).map(group => {
        const complete = group.filter(e => e.complete);
        return [
          group[0].suite,
          group[0].runAttempt > 1 ? 're-run' : 'first',
          complete.length,
          new Set(complete.map(e => e.commit)).size,
          group.length - complete.length,
          complete.length
            ? seconds(median(complete.map(e => e.durationMs)))
            : '-',
          rate(
            sum(complete, e => e.count('firstTry')),
            sum(complete, e => e.count('executed'))
          ),
        ];
      })
    )
  );
}

const failures = executions.flatMap(execution =>
  execution.tests
    .filter(test => test.outcome !== 'skipped')
    .map(test => ({ ...test, execution }))
);
const recurring = groupBy(
  failures.filter(
    test =>
      test.outcome === 'failed' || test.attempts.some(a => a.state === 'failed')
  ),
  nameOf
)
  .map(group => ({
    name: nameOf(group[0]),
    executions: new Set(group.map(f => f.execution)).size,
    commits: new Set(group.map(f => f.execution.commit)).size,
    recovered: group.filter(f => f.outcome === 'recovered').length,
    failed: group.filter(f => f.outcome === 'failed').length,
  }))
  .filter(test => test.executions > 1)
  .sort((a, b) => b.executions - a.executions);
if (recurring.length > 0) {
  section(
    'Recurring',
    'Failed a first attempt in more than one execution. Each needs an issue with an owner and a due date. Failures on different commits do not prove that a test is flaky.',
    table(
      [
        'Test',
        'Executions',
        'Commits',
        'Recovered',
        'Still failing',
        'Owner',
        'Due',
      ],
      recurring.map(t => [
        t.name,
        t.executions,
        t.commits,
        t.recovered,
        t.failed,
        'to assign',
        'to set',
      ])
    )
  );
}

const details = [
  ...failures.map(test => ({
    title: `${test.outcome}: ${nameOf(test)}`,
    note: test.attempts.map(a => `${a.state} in ${a.durationMs} ms`).join(', '),
    ...test,
  })),
  ...executions.flatMap(execution =>
    execution.outside.map(error => ({
      title: `outside a test: ${error.where}`,
      note: '',
      ...error,
      execution,
    }))
  ),
];
if (details.length > 0) {
  section('First diagnostics');
  for (const { title, note, diagnostic, execution } of details.slice(
    0,
    DETAILS_LIMIT
  )) {
    out.push(
      `<details><summary>${html(title)}</summary>`,
      `${execution.commit.slice(0, 9)}, run ${execution.runId}, workflow attempt ${execution.runAttempt}${note && `: ${note}`}`,
      `<pre>${html(diagnostic ?? 'no error recorded')}</pre>`,
      '</details>'
    );
  }
  if (details.length > DETAILS_LIMIT) {
    out.push(`${details.length - DETAILS_LIMIT} more in the JSON records.`);
  }
}

console.log(out.join('\n\n'));
