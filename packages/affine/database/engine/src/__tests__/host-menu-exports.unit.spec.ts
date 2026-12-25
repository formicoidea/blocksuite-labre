import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';

import { effects } from '../effects.js';
import * as engine from '../index.js';
import type { SortBy, SortUtils, Variable } from '../index.js';

/**
 * **A host opens the menus of a base from the engine's entry**, the one
 * `@labre/affine/data-view` re-exports.
 *
 * What it would have caught: the property menu, the number formats and the
 * sort panel left out of the entry, so a host that shows a property outside a
 * base redrew them, and its copy drifted from the base's.
 */

beforeAll(() => {
  menuEffects();
  effects();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('what a host imports from the entry', () => {
  test('the property menu, whole and by entry', () => {
    for (const name of [
      'popPropertyMenu',
      'propertyMenuItems',
      'popNewPropertyMenu',
      'inputConfig',
      'typeConfig',
      'dateModeConfig',
      'typeSettingsConfig',
    ]) {
      expect(engine, name).toHaveProperty(name, expect.any(Function));
    }
  });

  test('the number formats: listed, written and read back', () => {
    const types = engine.numberFormats.map(format => format.type);
    expect(new Set(types)).toEqual(new Set(engine.NumberFormatSchema.options));
    const text = engine.formatNumber(1234.5, 'numberWithCommas', 2);
    expect(engine.parseNumber(text)).toBe(1234.5);
  });

  test('the property types', () => {
    const { propertyPresets } = engine;
    expect(propertyPresets.numberPropertyConfig.type).toBe('number');
    expect(propertyPresets.selectPropertyConfig.type).toBe('select');
  });

  test('the sort panel, over rules the host keeps', async () => {
    const sortList$ = signal<SortBy[]>([
      { ref: { type: 'ref', name: 'title' }, desc: true },
    ]);
    const vars$ = signal<Variable[]>([
      {
        id: 'title',
        name: 'Title',
        type: engine.t.string.instance(),
        propertyType: 'text',
      },
    ]);
    const removeAll = vi.fn();
    const sortUtils: SortUtils = {
      sortList$,
      vars$,
      add: vi.fn(),
      move: vi.fn(),
      change: vi.fn(),
      remove: vi.fn(),
      removeAll,
    };
    const anchor = document.createElement('button');
    document.body.append(anchor);

    engine.popSortRoot(popupTargetFromElement(anchor), { sortUtils });

    const panel = await vi.waitUntil(() =>
      document.querySelector('sort-root-view')
    );
    expect(panel.sortUtils).toBe(sortUtils);
    document.querySelector<HTMLElement>('affine-menu .delete-item')?.click();
    expect(removeAll).toHaveBeenCalledOnce();
  });
});
