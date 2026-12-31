import { Container } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';
import { describe, expect, it, vi } from 'vitest';

import {
  DefaultOpenDocExtension,
  openDocActions,
  type OpenDocConfigItem,
  OpenDocExtension,
  openDocModeOf,
} from '../../services/open-doc-config.js';
import {
  OPEN_DOC_CENTER_PEEK,
  TranslationExtension,
} from '../../services/translation-service/index.js';

/**
 * The one list of « open » entries (`openDocActions`), which every toolbar,
 * right-click menu and row menu draws.
 *
 * What it would have caught: a host that declared nothing growing entries it
 * does not handle, a menu in another order than the host's, words a host
 * cannot translate, a page offered to open in full from itself, and the right
 * button taken for a middle one.
 */

const std = (
  extensions: { setup: (di: Container) => void }[],
  id = 'doc:home'
) => {
  const container = new Container();
  for (const extension of extensions) extension.setup(container);
  const provider = container.provider();
  return {
    store: { id },
    getOptional: provider.getOptional.bind(provider),
  } as unknown as BlockStdScope;
};

const target = (pageId = 'doc:child') => ({ pageId, open: vi.fn() });

const LABRE: OpenDocConfigItem[] = [
  { type: 'open-in-side-peek' },
  { type: 'open-in-active-view' },
  { type: 'open-in-new-tab' },
];

describe('openDocActions', () => {
  it('lists the modes the host declared, in its order, with our words', () => {
    const actions = openDocActions(
      std([DefaultOpenDocExtension, OpenDocExtension({ items: LABRE })]),
      target()
    );
    expect(actions.map(({ mode, label }) => [mode, label])).toEqual([
      ['open-in-side-peek', 'Open in side panel'],
      ['open-in-active-view', 'Open full page'],
      ['open-in-new-tab', 'Open in new tab'],
    ]);
    expect(actions.every(({ icon }) => icon)).toBe(true);
  });

  it('speaks the catalogue of the host, its own label included', () => {
    const t = (key: string) => (key === 'host.pane' ? 'Volet' : `[${key}]`);
    const actions = openDocActions(
      std([
        TranslationExtension({ t }),
        OpenDocExtension({
          items: [
            { type: 'open-in-side-peek', label: ['host.pane', 'Pane'] },
            { type: 'open-in-center-peek' },
          ],
        }),
      ]),
      target()
    );
    expect(actions.map(({ label }) => label)).toEqual([
      'Volet',
      `[${OPEN_DOC_CENTER_PEEK[0]}]`,
    ]);
  });

  it('asks the target for the mode it was picked for', () => {
    const page = target();
    const actions = openDocActions(
      std([OpenDocExtension({ items: LABRE })]),
      page
    );
    for (const { run } of actions) run();
    expect(page.open.mock.calls).toEqual(LABRE.map(({ type }) => [type]));
  });

  it('disables « full page » alone on a page that targets itself', () => {
    const actions = openDocActions(
      std([OpenDocExtension({ items: LABRE })], 'doc:child'),
      target()
    );
    expect(
      actions.filter(({ disabled }) => disabled).map(({ mode }) => mode)
    ).toEqual(['open-in-active-view']);
  });

  it('adds nothing for a host that declared nothing', () => {
    const undeclared = std([DefaultOpenDocExtension]);
    expect(openDocActions(undeclared, target())).toEqual([]);
    expect(openDocActions(std([]), target())).toEqual([]);
    // What the embedded view's toolbar offered already.
    expect(
      openDocActions(undeclared, target(), { keepOpenThisPage: true }).map(
        ({ mode, label }) => [mode, label]
      )
    ).toEqual([['open-in-active-view', 'Open this page']]);
  });
});

describe('openDocModeOf', () => {
  const mode = (init: MouseEventInit) =>
    openDocModeOf(new MouseEvent('click', init));

  it('reads the mode a click asks for', () => {
    expect(openDocModeOf()).toBeUndefined();
    expect(mode({})).toBeUndefined();
    expect(mode({ altKey: true })).toBeUndefined();
    expect(mode({ button: 2 })).toBeUndefined();
    expect(mode({ ctrlKey: true })).toBe('open-in-new-tab');
    expect(mode({ metaKey: true })).toBe('open-in-new-tab');
    expect(mode({ button: 1 })).toBe('open-in-new-tab');
    expect(mode({ ctrlKey: true, altKey: true })).toBe('open-in-new-view');
  });
});
