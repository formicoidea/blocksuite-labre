import {
  type DataSourceBase,
  type NewRowMenuOpener,
  NewRowMenuOpenerKey,
} from '@labre/affine-database-engine';
import { Container } from '@labre/global/di';
import { describe, expect, it, vi } from 'vitest';

// Keep the unrelated canvas styles out of this headless mount.
vi.mock('@labre/affine-widget-drag-handle', () => ({ getDropResult: vi.fn() }));

import { DatabaseBlockComponent } from '../database-block.js';
import { DatabaseDataSourceProvider } from '../service/index.js';
import {
  DatabaseNewRowMenuExtension,
  DatabaseNewRowMenuProvider,
  type DatabaseNewRowMenuService,
  type DatabaseNewRowMenuTarget,
} from '../service/new-row-menu.js';
import {
  DATABASE_NEW_RECORD_MORE,
  DATABASE_WORDINGS,
} from '../translations.js';

/**
 * The menu beside "New" (ADR 0035 amendment of 2026-10-14, labre PRD
 * REQ-DB-6, 14 and 15): the seam a host fills to offer its templates.
 *
 * What it would have caught:
 * - the seam answering when the host registered nothing or `null`, which
 *   would draw a chevron opening nothing in every host that never heard of
 *   it (`di.addImpl`, or a library default slipped in);
 * - a second registration throwing at boot instead of winning;
 * - the chevron's wording losing its key;
 * - `canOpen` made required, or its request changed shape: a host built on
 *   the seam's first release (`{ open }` alone) would stop compiling, and
 *   one that answers per block would stop being asked by block and view.
 *
 * The block's wiring (no chevron without the seam, the chevron's request,
 * the main part still adding a row) is held in a real editor by
 * `integration-test/…/page/database-seams.spec.ts`; the header button by
 * `database/engine/src/__tests__/new-row-menu.unit.spec.ts`.
 */

function resolve(extensions: { setup: (di: Container) => void }[]) {
  const container = new Container();
  for (const extension of extensions) extension.setup(container);
  return container.provider().getOptional(DatabaseNewRowMenuProvider);
}

describe('DatabaseNewRowMenuExtension', () => {
  it('answers nothing without a provider, or with null', () => {
    expect(resolve([])).toBeFalsy();
    expect(resolve([DatabaseNewRowMenuExtension(null)])).toBeFalsy();
  });

  it("answers the host's menu, and a later registration wins", () => {
    const first = { open: vi.fn() };
    const second = { open: vi.fn() };
    expect(resolve([DatabaseNewRowMenuExtension(first)])).toBe(first);
    expect(
      resolve([
        DatabaseNewRowMenuExtension(first),
        DatabaseNewRowMenuExtension(second),
      ])
    ).toBe(second);
  });

  it('only widens: open alone still types, canOpen takes the block and the view', () => {
    const firstRelease: DatabaseNewRowMenuService = { open: () => {} };
    const target: DatabaseNewRowMenuTarget = { blockId: 'b', viewId: 'v' };
    const perBlock: DatabaseNewRowMenuService = {
      open: () => {},
      canOpen: ({ blockId, viewId }) => blockId === 'b' && viewId === 'v',
    };
    expect(firstRelease.canOpen).toBeUndefined();
    expect(perBlock.canOpen?.(target)).toBe(true);
    expect(resolve([DatabaseNewRowMenuExtension(perBlock)])).toBe(perBlock);
  });

  it('labels the chevron with a key', () => {
    expect(DATABASE_NEW_RECORD_MORE).toEqual([
      'com.labre.database.new-record.more',
      'Templates and options',
    ]);
    expect(DATABASE_WORDINGS).toContain(DATABASE_NEW_RECORD_MORE);
  });

  it('passes the source of the opening mount only to open, even with identical block and view ids', () => {
    const menu = {
      open: vi.fn<DatabaseNewRowMenuService['open']>(),
      canOpen: vi.fn(() => true),
    };
    const mount = () => {
      const services = new Map<unknown, unknown>();
      const source = {
        viewMetas: [],
        serviceSet: (key: unknown, value: unknown) => services.set(key, value),
      } as unknown as DataSourceBase;
      const provider = {
        createDataSource: (
          _model: unknown,
          init: (dataSource: DataSourceBase) => void
        ) => {
          init(source);
          return source;
        },
      };
      const std = {
        provider: { getAll: () => new Map() },
        getOptional: (key: unknown) =>
          key === DatabaseNewRowMenuProvider
            ? menu
            : key === DatabaseDataSourceProvider
              ? provider
              : null,
      };
      const block = Object.create(DatabaseBlockComponent.prototype, {
        model: { value: { id: 'b', props: { externalSourceId: 'external' } } },
        std: { value: std },
        host: { value: {} },
        standalone$: { value: undefined },
      }) as DatabaseBlockComponent;
      expect(block.dataSource).toBe(source);
      return {
        source,
        opener: services.get(NewRowMenuOpenerKey) as NewRowMenuOpener,
      };
    };
    const a = mount(),
      b = mount();
    const anchor = document.createElement('button');
    a.opener.canOpen?.('v');
    expect(menu.canOpen).toHaveBeenCalledExactlyOnceWith({
      blockId: 'b',
      viewId: 'v',
    });
    b.opener.open(anchor, 'v');
    a.opener.open(anchor, 'v');
    expect(menu.open.mock.calls[0]?.[0].dataSource).toBe(b.source);
    expect(menu.open.mock.calls[1]?.[0].dataSource).toBe(a.source);
  });
});
