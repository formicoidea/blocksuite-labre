import { describe, expect, it, vi } from 'vitest';
import {
  compileFormula,
  evaluateFormula,
  formatFormula,
  type FormulaContext,
  type FormulaDefinition,
  type FormulaProperty,
  type FormulaValue,
} from '../core/formula/index.js';

const props = [
  { id: 'q', name: 'Quantité' },
  { id: 'p', name: 'Prix' },
  { id: 'total', name: 'Total' },
  { id: 'cost', name: 'Coût' },
];
const context: FormulaContext = { rowId: 'r1', read: () => undefined };
function compile(
  source: string,
  properties: readonly FormulaProperty[] = props,
  id?: string
) {
  const result = compileFormula(source, properties, id);
  if (result.status === 'error') throw new Error(JSON.stringify(result.error));
  return result.definition;
}
function result(source: string, ctx: FormulaContext = context) {
  return evaluateFormula(compile(source, ctx.properties), ctx);
}
function value(source: string, ctx: FormulaContext = context) {
  const evaluated = result(source, ctx);
  if (evaluated.status === 'error')
    throw new Error(JSON.stringify(evaluated.error));
  return evaluated.value;
}

describe('formula definition and reader boundary', () => {
  it('recomputes 36 then 48 from stable ids after a rename, preserving source and escaping quotes', () => {
    const definition = compile(
      'prop("Quantité") * prop("Prix")',
      props,
      'total'
    );
    expect(definition).toEqual({
      version: 1,
      expression: 'propId("q") * propId("p")',
      dependencies: ['q', 'p'],
    });
    let quantity = 3;
    const read = (id: string) =>
      id === 'q' ? quantity : id === 'p' ? 12 : undefined;
    const properties = [
      { id: 'q', name: 'Quantité "nette"' },
      { id: 'p', name: 'Prix' },
    ];
    const ctx = { ...context, properties, read };
    expect(evaluateFormula(definition, ctx)).toEqual({
      status: 'ready',
      value: 36,
    });
    quantity = 4;
    expect(evaluateFormula(definition, ctx)).toEqual({
      status: 'ready',
      value: 48,
    });
    const formatted = formatFormula(definition, properties);
    expect(formatted).toBe('prop("Quantité \\"nette\\"") * prop("Prix")');
    expect(compile(formatted, properties)).toEqual(definition);
    expect(
      evaluateFormula(definition, { ...ctx, properties: properties.slice(1) })
    ).toMatchObject({ status: 'error', error: { code: 'missing-property' } });
  });
  it('does not silently rebind a missing property to another with the same label', () => {
    const def = compile('prop("Prix")');
    const current = [{ id: 'new', name: 'Prix' }];
    expect(formatFormula(def, current)).toBe('propId("p")');
    expect(compileFormula(formatFormula(def, current), current)).toMatchObject({
      status: 'error',
      error: { code: 'missing-property' },
    });
    const same = [...current, ...props];
    expect(formatFormula(def, same)).toBe('propId("p")');
    expect(compileFormula('prop("Prix")', same)).toMatchObject({
      status: 'error',
      error: { code: 'ambiguous-property' },
    });
  });
  it('validates indirect cycles against the expression, even with forged dependency metadata', () => {
    const total = { ...compile('prop("Coût") * 2'), dependencies: [] };
    const schema = [
      ...props.slice(0, 2),
      { ...props[2]!, definition: total },
      props[3]!,
    ];
    expect(
      compileFormula('if(false,prop("Total"),0)', schema, 'cost')
    ).toMatchObject({ status: 'error', error: { code: 'cycle' } });
    expect(compileFormula('prop("Total")', props, 'total')).toMatchObject({
      status: 'error',
      error: { code: 'cycle' },
    });
    expect(compileFormula('prop("Total")', schema.slice(0, 3))).toMatchObject({
      status: 'error',
      error: { code: 'missing-property' },
    });
    const cost = compile('prop("Total")');
    const cyclic = [...schema.slice(0, 3), { ...props[3]!, definition: cost }];
    expect(
      evaluateFormula(cost, { ...context, properties: cyclic })
    ).toMatchObject({ status: 'error', error: { code: 'cycle' } });
  });
  it('memoizes cells within one read only and never coalesces missing or denied to zero', () => {
    const total = compile('prop("Quantité") * prop("Prix")');
    const properties = [
      ...props.slice(0, 2),
      { ...props[2]!, definition: total },
    ];
    const twice = compile('prop("Total") + prop("Total")', properties);
    expect(twice.dependencies).toEqual(['total']);
    const read = vi.fn((id: string): FormulaValue | undefined =>
      id === 'p' ? 12 : 3
    );
    const ctx = { ...context, properties, read };
    expect(evaluateFormula(twice, ctx)).toEqual({ status: 'ready', value: 72 });
    expect(read).toHaveBeenCalledTimes(2);
    read.mockReturnValue(null);
    expect(evaluateFormula(twice, ctx)).toEqual({
      status: 'ready',
      value: null,
    });
    read.mockReturnValue(undefined);
    expect(evaluateFormula(twice, ctx)).toMatchObject({
      status: 'error',
      error: { code: 'unavailable' },
    });
    read.mockImplementation(() => {
      throw Error('private data');
    });
    expect(JSON.stringify(evaluateFormula(twice, ctx))).not.toContain(
      'private data'
    );
  });
  it('resolves related properties against the current row projection and observes revocation', () => {
    const properties = [
      { id: 'r', name: 'Tasks' },
      { id: 's', name: 'Status' },
    ];
    const statuses = new Map([
      ['1', 'open'],
      ['2', 'closed'],
      ['3', 'open'],
    ]);
    const read = vi.fn((id: string, row: string) =>
      id === 'r'
        ? [...statuses.keys()].map(id => ({ kind: 'page' as const, id }))
        : id === 's'
          ? statuses.get(row)
          : undefined
    );
    const def = compile(
      'prop("Tasks").filter(current.prop("Status") != "closed").map(current.prop("Status")).unique()',
      properties
    );
    expect(def.dependencies).toEqual(['r', 's']);
    expect(evaluateFormula(def, { ...context, properties, read })).toEqual({
      status: 'ready',
      value: ['open'],
    });
    statuses.delete('1');
    statuses.delete('3');
    read.mockClear();
    expect(evaluateFormula(def, { ...context, properties, read })).toEqual({
      status: 'ready',
      value: [],
    });
    expect(read).not.toHaveBeenCalledWith('s', '1');
    expect(read).not.toHaveBeenCalledWith('s', '3');
  });
  it('reports source offsets for syntax and calculation errors without returning partial aggregates', () => {
    expect(compileFormula('1 + )')).toEqual({
      status: 'error',
      error: { code: 'syntax', start: 4, end: 5 },
    });
    expect(result('sum(1, 2/0, 3)')).toEqual({
      status: 'error',
      error: { code: 'division-by-zero', start: 7, end: 10 },
    });
    expect(result('1e300 * 1e40')).toMatchObject({
      status: 'error',
      error: { code: 'invalid-number' },
    });
    expect(result('1 + true')).toMatchObject({
      status: 'error',
      error: { code: 'type' },
    });
  });
});

describe('operators, calls and scope', () => {
  it.each([
    ['2 * 3 + 4 / 2', 8],
    ['2 ^ 3 ^ 2', 512],
    ['-2 ^ 2', -4],
    ['2 + 5 % 3', 4],
    ['(1 + 2) * 4', 12],
    ['true ? 3 : 1/0', 3],
    ['!false and not false && (true || false)', true],
    ['false or and(true, or(false, true))', true],
    ['false && 1/0', false],
    ['true || 1/0', true],
    ['1 <= 2 && 2 >= 1 && 3 > 2 && 1 < 2', true],
    ['1 == 1 && 1 != 2 && "x" !== 1', true],
    ['"café".trim().upper() + "!"', 'CAFÉ!'],
    ['let(α, 12, α * 3)', 36],
    ['[1,2].map([3,4].map(current + index).sum() + current)', [9, 10]],
    ['"prop(\\"Prix\\")"', 'prop("Prix")'],
    ['max(null,0,-1)', 0],
    ['mean([null,null])', null],
  ] as const)('%s', (source, expected) => {
    expect(value(source)).toEqual(expected);
  });
  it.each([
    'current',
    'index',
    'let(x,1,x)+x',
    'prop(42)',
    'prop("Prix"+"")',
    '"a".length',
    'constructor("x")',
    '__proto__()',
    '1;2',
    'a.b()',
    'a = 3',
    '[]["x"]',
    '{a:1}',
    '1 2',
    '"x',
    '1+',
    '1.2.3',
    '(2',
    '1e9999',
    'pi(1)',
    'let(4,4,4)',
    'lets(a,1,b,2)',
  ])('refuses %s', source => {
    expect(compileFormula(source).status).toBe('error');
  });
  it('checks persisted expressions again and limits excessive nesting, large values and regex complexity', () => {
    const def = (expression: string): FormulaDefinition => ({
      version: 1,
      expression,
      dependencies: [],
    });
    for (const source of [
      'prop("Prix")',
      'unknown()',
      'x',
      '()',
      '*',
      '1'.repeat(8193),
    ]) {
      expect(evaluateFormula(def(source), context).status).toBe('error');
    }
    expect(compileFormula('('.repeat(80) + '1' + ')'.repeat(80))).toMatchObject(
      { status: 'error', error: { code: 'limit' } }
    );
    expect(result('repeat("a",1e12)')).toMatchObject({
      status: 'error',
      error: { code: 'limit' },
    });
    expect(result('test("a","(a+)+")')).toMatchObject({
      status: 'error',
      error: { code: 'invalid-pattern' },
    });
    expect(result('test("a","a*a*")')).toMatchObject({
      status: 'error',
      error: { code: 'invalid-pattern' },
    });
    expect(result('link("click","javascript:alert(1)")')).toMatchObject({
      status: 'error',
      error: { code: 'invalid-link' },
    });
    expect(
      evaluateFormula(
        { ...def('1'), version: 2 } as unknown as FormulaDefinition,
        context
      )
    ).toMatchObject({ status: 'error', error: { code: 'version' } });
  });
});

describe('calendar calculations', () => {
  const paris = { ...context, timeZone: 'Europe/Paris', locale: 'fr-FR' };
  it('keeps local noon across a spring transition, unlike a duration of 24 hours', () => {
    const noon = 'parseDate("2026-03-28T12:00")';
    expect(value('dateAdd(' + noon + ',1,"days").hour()', paris)).toBe(12);
    expect(value('dateAdd(' + noon + ',24,"hours").hour()', paris)).toBe(13);
    expect(
      value(
        'dateBetween(dateAdd(' + noon + ',1,"days"),' + noon + ',"hours")',
        paris
      )
    ).toBe(23);
    expect(
      value(
        'dateBetween(dateAdd(' + noon + ',1,"days"),' + noon + ',"days")',
        paris
      )
    ).toBe(1);
  });
  it('formats calendar years and handles gaps and folds deterministically', () => {
    expect(
      value(
        'formatDate(parseDate("2026-12-31T23:10Z"),"D MMMM YYYY HH:mm")',
        paris
      )
    ).toBe('1 janvier 2027 00:10');
    expect(value('parseDate("2026-03-29T02:15").hour()', paris)).toBe(3);
    expect(value('parseDate("2026-10-25T02:15").timestamp()', paris)).toBe(
      Date.parse('2026-10-25T00:15Z')
    );
    expect(
      value(
        'dateBetween(parseDate("2028-02-29"),parseDate("2027-02-28"),"years")'
      )
    ).toBe(1);
    expect(value('dateAdd(parseDate("2028-02-29"),1,"years").date()')).toBe(28);
  });
});
