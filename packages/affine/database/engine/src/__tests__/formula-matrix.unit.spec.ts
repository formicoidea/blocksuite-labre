import { describe, expect, it } from 'vitest';
import {
  FORMULA_FUNCTIONS,
  compileFormula,
  evaluateFormula,
  type FormulaContext,
  type FormulaValue,
} from '../core/formula/index.js';

// Independent oracles from the P1 acceptance matrix. !code denotes a failure.
type Pair = [string, FormulaValue, string, FormulaValue];
const matrix: Record<string, Pair> = {
  if: ['if(true, 36, 0)', 36, 'if(false, 7/0, 0)', 0],
  ifs: ['ifs(false, 8, true, 4, 0)', 4, 'ifs(false, 7)', null],
  empty: ['empty([])', true, 'empty(0)', true],
  equal: ['equal("é", "é")', true, 'equal(0, false)', false],
  unequal: ['unequal(2, 4)', true, 'unequal([2], [2])', false],
  let: ['let(n, 12, 3*n)', 36, 'let(n, 4, let(n, 0, n))', 0],
  lets: [
    'lets(n, 3, total, n*12, total)',
    36,
    'lets(n, 3, x, n/0, x)',
    '!division-by-zero',
  ],
  length: ['length([2,4,12])', 3, 'length("🏠")', 1],
  substring: ['substring("Équipe", 1, 4)', 'qui', 'substring("Équipe", 9)', ''],
  contains: ['contains("Bleu","le")', true, 'contains("Bleu", "")', true],
  test: ['test("A9", "\\\\d")', true, 'test("a","(")', '!invalid-pattern'],
  match: ['match("4s 23s", "\\\\d+")', ['4', '23'], 'match("A","b")', []],
  replace: ['replace("a a","a","b")', 'b a', 'replace("abc","z","b")', 'abc'],
  replaceAll: [
    'replaceAll("a a","a","b")',
    'b b',
    'replaceAll("a","a","")',
    '',
  ],
  lower: ['lower("ÉCOLE")', 'école', 'lower("")', ''],
  upper: ['upper("École")', 'ÉCOLE', 'upper("ß")', 'SS'],
  repeat: ['repeat("ab",3)', 'ababab', 'repeat("ab",0)', ''],
  link: [
    'link("Site","https://example.org")',
    { kind: 'text', text: 'Site', url: 'https://example.org' },
    'link("A","file:///tmp")',
    '!invalid-link',
  ],
  style: [
    'style("A","b","blue")',
    { kind: 'text', text: 'A', styles: ['b', 'blue'] },
    'style("A","unknown")',
    '!invalid-style',
  ],
  unstyle: [
    'unstyle(style("A","b","i"),"b")',
    { kind: 'text', text: 'A', styles: ['i'] },
    'unstyle("A")',
    'A',
  ],
  format: ['format(36)', '36', 'format(null)', ''],
  formatNumber: [
    'formatNumber(36,"usd",2)',
    '$36.00',
    'formatNumber(0,"percent",0)',
    '0%',
  ],
  trim: ['trim("  café   ")', 'café', 'trim("   ")', ''],
  add: ['add(3,12)', 15, 'add(-3,3)', 0],
  subtract: ['subtract(12,3)', 9, 'subtract(0,3)', -3],
  multiply: ['multiply(3,12)', 36, 'multiply(0,-3)', 0],
  mod: ['mod(12,5)', 2, 'mod(1,0)', '!division-by-zero'],
  pow: ['pow(3,2)', 9, 'pow(2,-2)', 0.25],
  divide: ['divide(12,3)', 4, 'divide(0,0)', '!division-by-zero'],
  min: ['min([2,4,12],1)', 1, 'min([])', null],
  max: ['max(2,4,12)', 12, 'max([])', null],
  sum: ['sum([2,4],12)', 18, 'sum([null])', null],
  median: ['median(2,4,12)', 4, 'median([2,4])', 3],
  mean: ['mean(2,4,12)', 6, 'mean([null,0])', 0],
  abs: ['abs(-3)', 3, 'abs(0)', 0],
  round: ['round(1.005,2)', 1.01, 'round(174,-1)', 170],
  ceil: ['ceil(1.2)', 2, 'ceil(-0.2)', 0],
  floor: ['floor(1.8)', 1, 'floor(-0.2)', -1],
  sqrt: ['sqrt(36)', 6, 'sqrt(-1)', '!invalid-number'],
  cbrt: ['cbrt(8)', 2, 'cbrt(-8)', -2],
  exp: ['exp(0)', 1, 'exp(1000)', '!invalid-number'],
  ln: ['ln(e())', 1, 'ln(0)', '!invalid-number'],
  log10: ['log10(1000)', 3, 'log10(-1)', '!invalid-number'],
  log2: ['log2(8)', 3, 'log2(0)', '!invalid-number'],
  sign: ['sign(-3)', -1, 'sign(0)', 0],
  pi: ['pi()', 3.141592653589793, 'pi(1)', '!arity'],
  e: ['e()', 2.718281828459045, 'e(1)', '!arity'],
  toNumber: ['toNumber("-3.5")', -3.5, 'toNumber("abc")', '!invalid-number'],
  now: ['timestamp(now())', 1798761540000, 'now(1)', '!arity'],
  today: ['timestamp(today())', 1798675200000, 'hour(today())', 0],
  minute: ['minute(now())', 59, 'minute(today())', 0],
  hour: ['hour(now())', 23, 'hour(fromTimestamp(0))', 0],
  day: ['day(now())', 4, 'day(parseDate("2026-12-27"))', 7],
  date: ['date(now())', 31, 'date(parseDate("2028-02-29"))', 29],
  week: [
    'week(parseDate("2026-04-06"))',
    15,
    'week(parseDate("2027-01-01"))',
    53,
  ],
  month: ['month(now())', 12, 'month(parseDate("2026-01-01"))', 1],
  year: ['year(now())', 2026, 'year(fromTimestamp(-1))', 1969],
  dateAdd: [
    'dateAdd(parseDate("2026-01-01"),1,"weeks").date()',
    8,
    'dateAdd(parseDate("2028-02-28"),1,"days").date()',
    29,
  ],
  dateSubtract: [
    'dateSubtract(now(),3,"hours").hour()',
    20,
    'dateSubtract(parseDate("2028-03-31"),1,"months").date()',
    29,
  ],
  dateBetween: [
    'dateBetween(now(),today(),"hours")',
    23,
    'dateBetween(today(),now(),"minutes")',
    -1439,
  ],
  dateRange: [
    'dateRange(today(),now())',
    { kind: 'date', start: 1798675200000, end: 1798761540000 },
    'dateRange(now(),today())',
    '!invalid-date',
  ],
  dateStart: [
    'dateStart(dateRange(today(),now())).hour()',
    0,
    'dateStart(now()).hour()',
    23,
  ],
  dateEnd: [
    'dateEnd(dateRange(today(),now())).hour()',
    23,
    'dateEnd(today()).hour()',
    0,
  ],
  timestamp: [
    'timestamp(now())',
    1798761540000,
    'timestamp(fromTimestamp(0))',
    0,
  ],
  fromTimestamp: [
    'fromTimestamp(1000)',
    { kind: 'date', start: 1000 },
    'fromTimestamp(-1)',
    { kind: 'date', start: -1 },
  ],
  formatDate: [
    'formatDate(now(),"DD/MM/YYYY HH:mm")',
    '31/12/2026 23:59',
    'formatDate(today(),"")',
    '',
  ],
  parseDate: [
    'parseDate("1970-01-01T01:00+01:00")',
    { kind: 'date', start: 0 },
    'parseDate("2026-02-29")',
    '!invalid-date',
  ],
  name: ['name(prop("Author"))', 'Léa', 'name(null)', '!type'],
  email: [
    'email(prop("Author"))',
    'lea@example.invalid',
    'email(prop("Member"))',
    null,
  ],
  id: ['id(prop("Tasks").first())', 't1', 'id()', 'r1'],
  at: ['at([2,4,12],1)', 4, 'at([],0)', null],
  first: ['first([2,4])', 2, 'first([])', null],
  last: ['last([2,4])', 4, 'last([])', null],
  slice: ['slice([2,4,12],1,2)', [4], 'slice([],1)', []],
  concat: ['concat([2],[4,12])', [2, 4, 12], 'concat([],[])', []],
  sort: ['sort([12,4,2])', [2, 4, 12], 'sort([2,4,12],-current)', [12, 4, 2]],
  reverse: ['reverse([2,4])', [4, 2], 'reverse([])', []],
  join: ['join([2,4],"/")', '2/4', 'join([], "/")', ''],
  split: ['split("a-b","-")', ['a', 'b'], 'split("a","-")', ['a']],
  unique: ['unique([2,4,2])', [2, 4], 'unique([0,false,0])', [0, false]],
  includes: ['includes([2,4],2)', true, 'includes([],0)', false],
  find: ['find([2,4],current>2)', 4, 'find([2],current>2)', null],
  findIndex: ['findIndex([2,4],current>2)', 1, 'findIndex([2],current>2)', -1],
  filter: ['filter([2,4],current>2)', [4], 'filter([],false)', []],
  some: ['some([2,4],current>2)', true, 'some([],true)', false],
  every: ['every([2,4],current>2)', false, 'every([],false)', true],
  map: ['map([2,4],current+index)', [2, 5], 'map([],current)', []],
  flat: ['flat([[2,4],[12]])', [2, 4, 12], 'flat([[],[[]]])', [[]]],
};

const values = new Map<string, FormulaValue>([
  [
    'a',
    { kind: 'person', id: 'u1', name: 'Léa', email: 'lea@example.invalid' },
  ],
  ['b', { kind: 'person', id: 'u2', name: 'Sam' }],
  ['t', [{ kind: 'page', id: 't1' }]],
]);
const props = [
  { id: 'a', name: 'Author' },
  { id: 'b', name: 'Member' },
  { id: 't', name: 'Tasks' },
];
const context: FormulaContext = {
  rowId: 'r1',
  now: Date.parse('2026-12-31T23:59:00Z'),
  timeZone: 'UTC',
  locale: 'en-US',
  properties: props,
  read: id => values.get(id),
};

describe('P1 formula matrix', () => {
  it('exposes all 88 distinct functions to every consumer', () => {
    expect(FORMULA_FUNCTIONS.map(f => f.name).sort()).toEqual(
      Object.keys(matrix).sort()
    );
    expect(FORMULA_FUNCTIONS).toHaveLength(88);
  });
  for (const [name, [normal, value, edge, boundary]] of Object.entries(
    matrix
  )) {
    it.each([
      [normal, value],
      [edge, boundary],
    ] as const)(name + ' · %s', (source, expected) => {
      expect(source).toContain(name + '(');
      const compiled = compileFormula(source, props);
      const result =
        compiled.status === 'error'
          ? compiled
          : evaluateFormula(compiled.definition, context);
      if (typeof expected === 'string' && expected.startsWith('!')) {
        expect(result).toMatchObject({
          status: 'error',
          error: { code: expected.slice(1) },
        });
      } else {
        expect(result).toEqual({ status: 'ready', value: expected });
      }
    });
  }
});
