/**
 * Fails the test that prints: a line on the console is a defect the assertions
 * did not see, or an expected refusal the spec should assert (#919).
 *
 * A setup file, not Vitest's `onConsoleLog`. That hook filters what a reporter
 * displays: throwing in it reddened the run without naming a test, the
 * `minimal` reporter never calls it for a passing file, and Vitest ignores it
 * in a project's config, so the run from the repository root had no guard.
 *
 * There is no list of accepted lines. A spec that expects one replaces the
 * method (`vi.spyOn(console, 'error').mockImplementation(…)`) and asserts it.
 */
import { format } from 'node:util';

import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

/** What Lit and KaTeX print once when they load outside a production page. */
const LOAD_NOTICES = [
  'lit.dev/msg/dev-mode',
  "KaTeX doesn't work in quirks mode",
];

const printed: string[] = [];

(['debug', 'log', 'info', 'warn', 'error'] as const).forEach(level => {
  const original = console[level];
  console[level] = (...args: unknown[]) => {
    const line = format(...args);
    if (LOAD_NOTICES.some(notice => line.includes(notice))) return;
    printed.push(`console.${level}: ${line}`);
    original.apply(console, args);
  };
});

function failOnPrinted(when: string) {
  const lines = printed.splice(0);
  if (lines.length) {
    throw new Error(`Unexpected console output ${when}:\n${lines.join('\n')}`);
  }
}

// Hooks unwind in reverse, so these « after » run last, once the spec's own
// hooks are done.
beforeAll(() => failOnPrinted('while the file loaded'));
beforeEach(() => failOnPrinted('before the test, in a beforeAll or afterAll'));
afterEach(() => failOnPrinted('during the test'));
afterAll(() => failOnPrinted('after the tests, in an afterAll'));
