/**
 * Where a cell write is refused or merged (ADR 0062, amendment of
 * 2026-12-12): one place each, so every path inherits it.
 *
 * What it would have caught:
 * - a readonly column (a rollup, a locked view) written by a paste, a
 *   drag-to-fill, Delete or a group move: only its edit mode was refused,
 *   every other path reaches `Cell.valueSet` / `jsonValueSet` or
 *   `Property.valueSetFromString`;
 * - `jsonValueSet` not handing the cell's old value to `fromJson`, so a
 *   relation written by the group-by lost what its links carry;
 * - a parse that could not read the text (a relation whose rows are
 *   loading) writing anyway: an unchanged value is never written;
 * - the group-by writing its json (`string[]` of ids) as the RAW value when
 *   a card is added to a group or ungrouped.
 */
import { signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';
import zod from 'zod';

import { valueGroupByRules } from '../core/group-by/rules.js';
import { GroupTrait } from '../core/group-by/trait.js';
import { CellBase } from '../core/view-manager/cell.js';
import { PropertyBase } from '../core/view-manager/property.js';

const OLD = { links: [{ docId: 'a', elementId: 'e' }] };

function fixture() {
  const readonly$ = signal(false);
  const writes: unknown[] = [];
  const fromJson = vi.fn(
    ({ value, oldValue }: { value: unknown; oldValue?: unknown }) => ({
      json: value,
      oldValue,
    })
  );
  const config = {
    rawValue: {
      toJson: ({ value }: { value: unknown }) => value,
      fromJson,
      // `keep` stands for a text the type cannot read yet.
      fromString: ({
        value,
        oldValue,
      }: {
        value: string;
        oldValue?: unknown;
      }) => (value === 'keep' ? { value: oldValue } : { value }),
    },
    jsonValue: { schema: zod.any(), isEmpty: () => false },
  };
  const dataSource = {
    cellValueGet: () => OLD,
    cellValueChange: (_row: string, _prop: string, value: unknown) => {
      writes.push(value);
    },
    propertyMetaGet: () => ({ config }),
  };
  const property = {
    readonly$,
    meta$: signal({ config }),
    data$: signal({}),
  };
  const view = { manager: { dataSource }, propertyGetOrCreate: () => property };
  const cell = new CellBase(view as never, 'p', 'r');
  return { readonly$, writes, fromJson, cell, dataSource };
}

describe('a cell write', () => {
  it('reaches the source while the column is writable', () => {
    const { cell, writes } = fixture();
    cell.valueSet('v');
    cell.jsonValueSet(['b']);
    expect(writes).toEqual(['v', { json: ['b'], oldValue: OLD }]);
  });

  it('is refused on a readonly column, json included', () => {
    const { cell, writes, readonly$ } = fixture();
    readonly$.value = true;
    cell.valueSet('v');
    cell.valueSet(undefined);
    cell.jsonValueSet(['b']);
    expect(writes).toEqual([]);
  });
});

describe('Property.valueSetFromString (paste, Delete, a typed draft)', () => {
  function property() {
    const { readonly$, dataSource } = fixture();
    const fake = {
      readonly$,
      valueGet: () => OLD,
      parseValueFromString: PropertyBase.prototype.parseValueFromString,
      type$: signal('t'),
      data$: signal({}),
      dataSource,
      dataUpdate: vi.fn(),
      valueSet: vi.fn(),
    };
    const setFromString = (text: string) =>
      PropertyBase.prototype.valueSetFromString.call(fake as never, 'r', text);
    return { fake, readonly$, setFromString };
  }

  it('writes what the type parsed', () => {
    const { fake, setFromString } = property();
    setFromString('new');
    expect(fake.valueSet).toHaveBeenCalledWith('r', 'new');
  });

  it('writes nothing when the type hands the old value back', () => {
    const { fake, setFromString } = property();
    setFromString('keep');
    expect(fake.valueSet).not.toHaveBeenCalled();
  });

  it('refuses a paste and a clear on a readonly column', () => {
    const { fake, readonly$, setFromString } = property();
    readonly$.value = true;
    setFromString('pasted');
    setFromString('');
    expect(fake.valueSet).not.toHaveBeenCalled();
    expect(fake.dataUpdate).not.toHaveBeenCalled();
  });
});

describe('the group-by writes a card’s value as json', () => {
  function trait(old: string[]) {
    const jsonValueSet = vi.fn();
    const valueSet = vi.fn();
    const cell = { jsonValue$: { value: old }, jsonValueSet, valueSet };
    const config = valueGroupByRules.find(
      rule => rule.name === 'multi-select'
    )!;
    const group = Object.create(GroupTrait.prototype) as GroupTrait;
    Object.assign(group, {
      view: { lockRows: vi.fn(), cellGetOrCreate: () => cell },
      groupDataMap$: signal({ b: { value: 'b', rows: [] } }),
      groupInfo$: signal({
        config,
        property: { id: 'p' },
        tType: config.matchType,
      }),
      property$: signal({ id: 'p' }),
    });
    return { group, jsonValueSet, valueSet };
  }

  it('adds to a group', () => {
    const { group, jsonValueSet, valueSet } = trait(['a']);
    group.addToGroup('r', 'b');
    expect(jsonValueSet).toHaveBeenCalledWith(['a', 'b']);
    expect(valueSet).not.toHaveBeenCalled();
  });

  it('leaves a card already in the group unchanged', () => {
    const { group, jsonValueSet, valueSet } = trait(['a', 'b']);
    group.addToGroup('r', 'b');
    expect(jsonValueSet).not.toHaveBeenCalled();
    expect(valueSet).not.toHaveBeenCalled();
  });

  it('ungroups', () => {
    const { group, jsonValueSet, valueSet } = trait(['a', 'b']);
    group.removeFromGroup('r', 'b');
    expect(jsonValueSet).toHaveBeenCalledWith(['a']);
    expect(valueSet).not.toHaveBeenCalled();
  });
});
