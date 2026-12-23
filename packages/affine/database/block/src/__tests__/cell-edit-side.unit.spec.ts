/**
 * Every cell renderer of the library picks its side (ADR 0066): it hands the
 * value its editor holds to the shared commit, or it holds none. A cell that
 * keeps a value back without saying so loses it when it leaves the DOM, and
 * writes over a colleague's: number, date, link and progress each did, one
 * after the other. A new cell class fails here until it is listed; the reason
 * beside it is what a reviewer checks.
 */
import { expect, test } from 'vitest';

const HOLDS = 'declares `editedValue`';
const SIDES: Record<string, string> = {
  DateCell: HOLDS,
  LinkCell: HOLDS,
  NumberCell: HOLDS,
  ProgressCell: HOLDS,
  TextCell: HOLDS,
  CheckboxCell: 'writes at once: the toggle',
  MultiSelectCell: 'writes at once: each pick',
  RelationCell: 'writes at once: each pick',
  SelectCell: 'writes at once: the pick',
  HeaderAreaTextCell: 'edits its shared text live',
  RichTextCell: 'edits its shared text live',
  CreatedTimeCell: 'no editor',
  FormulaCell: 'no editor',
  IconCell: 'no editor',
  ImageCell: 'no editor',
  RollupCell: 'no editor',
};

const sources = Object.entries(
  import.meta.glob<string>(
    ['../**/*.ts', '../../../engine/src/**/*.ts', '!**/__tests__/**'],
    { query: '?raw', import: 'default', eager: true }
  )
);

/** Each class of the library that extends the base cell, and its body. */
const cells = sources.flatMap(([, source]) =>
  [
    ...source.matchAll(
      /class (\w+)(?:<[^{]*?>)?\s+extends\s+BaseCellRenderer\b([\s\S]*?)\n}/g
    ),
  ].map(([, name, body]) => [name!, body!] as const)
);

test('every cell class has picked its side', () => {
  expect(cells.map(([name]) => name).sort()).toEqual(Object.keys(SIDES).sort());
});

test.each(cells)('%s declares its editor, or holds nothing', (name, body) => {
  expect(/\bprotected override editedValue\(/.test(body)).toBe(
    SIDES[name] === HOLDS
  );
});

const registered = sources.filter(([, source]) =>
  source.includes('.createPropertyMeta({')
);

test('every registered column type draws with a listed cell', () => {
  expect(registered.length).toBeGreaterThan(10);
  for (const [path, source] of registered) {
    // Another column's renderer, listed with that column.
    if (source.includes('.renderer.cellRenderer')) continue;
    const name = source.match(/createFromBaseCellRenderer\((\w+)\)/)?.[1];
    expect(Object.keys(SIDES), path).toContain(name);
  }
});
