/**
 * GUARD — `closeOnSelect: false` keeps the WHOLE menu open, a pick inside a
 * sub-menu included.
 *
 * What it would have caught (relation and rollup recette, ADR 0062): a kept-
 * open pick still ran the menu's `onComplete`, and a sub-menu's
 * `onComplete` closes its parents, so each choice in the column's
 * "Relation", "Property" and "Calculate" sub-menus closed the column menu.
 * A pick in the root menu ("Show on") stayed open, which hid the bug.
 */
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@floating-ui/dom', async importOriginal => {
  const actual = await importOriginal<typeof import('@floating-ui/dom')>();
  return {
    ...actual,
    autoUpdate: () => () => {},
    computePosition: () =>
      Promise.resolve({
        x: 0,
        y: 0,
        placement: 'bottom' as const,
        strategy: 'absolute' as const,
        middlewareData: {},
      }),
  };
});

import { effects, menu } from '../context-menu/index.js';
import {
  popMenu,
  popupTargetFromElement,
} from '../context-menu/menu-renderer.js';

beforeAll(() => {
  effects();
});

beforeEach(() => {
  document.body.replaceChildren();
});

/** The root menu and its open sub-menu. */
const BOTH_OPEN = 2;

async function pickInSubMenu(closeOnSelect: boolean | undefined) {
  const anchor = document.createElement('div');
  document.body.append(anchor);
  const select = vi.fn();
  const onClose = vi.fn();
  popMenu(popupTargetFromElement(anchor), {
    options: {
      onClose,
      items: [
        menu.subMenu({
          name: 'Relation',
          options: {
            items: [
              menu.action({
                name: 'Projects',
                testId: 'pick',
                ...(closeOnSelect === undefined ? {} : { closeOnSelect }),
                select,
              }),
            ],
          },
        }),
      ],
    },
  });
  const root = document.querySelector('affine-menu');
  await (root as { updateComplete?: Promise<unknown> })?.updateComplete;
  document.querySelector<HTMLElement>('affine-menu-sub-menu')?.click();
  const menus = document.querySelectorAll('affine-menu');
  await (menus[1] as { updateComplete?: Promise<unknown> })?.updateComplete;
  expect(menus).toHaveLength(BOTH_OPEN);
  document.querySelector<HTMLElement>('[data-testid="pick"]')?.click();
  expect(select).toHaveBeenCalledTimes(1);
  return { onClose };
}

describe('a pick in a sub-menu', () => {
  test('keeps the menu and its sub-menu open with closeOnSelect: false', async () => {
    const { onClose } = await pickInSubMenu(false);
    expect(document.querySelectorAll('affine-menu')).toHaveLength(BOTH_OPEN);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('closes the whole menu by default, as before', async () => {
    const { onClose } = await pickInSubMenu(undefined);
    expect(document.querySelectorAll('affine-menu')).toHaveLength(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
