import {
  effects as menuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import {
  TOOLBAR_DELETE,
  TranslationProvider,
} from '@labre/affine-shared/services';
import { type BlockStdScope, stdContext } from '@labre/std';
import { ContextProvider } from '@lit/context';
import { signal } from '@preact/signals-core';
import { render, type TemplateResult } from 'lit';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { coreEffects } from '../core/effect.js';
import { sortTraitKey } from '../core/sort/manager.js';
import type { SortUtils } from '../core/sort/utils.js';
import { wordingOf } from '../core/utils/wording.js';
import type { DataViewWidgetProps } from '../core/widget/types.js';
import { DATA_VIEW_SORT_ADD, DATA_VIEW_SORT_COUNT } from '../translations.js';
import { renderSortBar } from '../widget-presets/quick-setting-bar/sort/index.js';
import { popSortRoot } from '../widget-presets/quick-setting-bar/sort/root-panel.js';

/**
 * The sort pill of a base's quick-setting bar and its menu, in the host
 * language (labre recette of the 4.5.0: « 1 Sort », « Add sort » and
 * « Delete » in a French app). The pill wrote its count as a literal, and its
 * menu asked a `this` that a module-level arrow does not have, so both read
 * English whatever the host's catalogue said.
 */

const french: Record<string, string> = {
  [DATA_VIEW_SORT_COUNT[0]]: '{{count}} tri(s)',
  [DATA_VIEW_SORT_ADD[0]]: 'Ajouter un tri',
  [TOOLBAR_DELETE[0]]: 'Supprimer',
};

// A `{{name}}` placeholder: matches "{{count}}" in "{{count}} tri(s)", not
// "{count}".
// https://regex101.com/?regex=%5C%7B%5C%7B(%5Cw%2B)%5C%7D%5C%7D&testString=%7B%7Bcount%7D%7D%20tri(s)
const PLACEHOLDER = /\{\{(\w+)\}\}/g;

const frenchStd = {
  getOptional: (id: unknown) =>
    id === TranslationProvider
      ? {
          t: (key: string, params?: Record<string, string | number>) =>
            french[key]?.replace(PLACEHOLDER, (_, name: string) =>
              String(params?.[name])
            ),
          language: 'fr',
        }
      : null,
} as unknown as BlockStdScope;

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-menu')) menuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the sort pill', () => {
  it('counts its sorts in the host language', () => {
    const sortTrait = { sortList$: signal([{}, {}]) };
    const props = {
      dataViewLogic: {
        view: {
          traitGet: (key: unknown) =>
            key === sortTraitKey ? sortTrait : undefined,
        },
      },
    } as unknown as DataViewWidgetProps;
    const host = document.createElement('div');
    render(renderSortBar(props, wordingOf(frenchStd)) as TemplateResult, host);
    const pill = host.querySelector<HTMLElement & { text: unknown }>(
      'data-view-component-button'
    );
    expect(pill?.text).toBe('2 tri(s)');
  });

  it('words its menu in the host language', async () => {
    const editor = document.createElement('div');
    new ContextProvider(editor, {
      context: stdContext,
      initialValue: frenchStd,
    }).hostConnected();
    const anchor = document.createElement('button');
    editor.append(anchor);
    document.body.append(editor);

    popSortRoot(popupTargetFromElement(anchor), {
      sortUtils: { sortList: [], removeAll: () => {} } as unknown as SortUtils,
    });
    await new Promise(resolve => requestAnimationFrame(resolve));

    const text = document.body.textContent ?? '';
    expect(text).toContain('Ajouter un tri');
    expect(text).toContain('Supprimer');
  });
});
