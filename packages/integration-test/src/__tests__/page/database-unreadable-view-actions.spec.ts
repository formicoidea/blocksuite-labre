import {
  type DatabaseBlockComponent,
  DatabaseDataSourceProvider,
  HostedDataSourceBase,
  type HostedSource,
  type HostedSourceUnavailable,
  hostedTitleColumnConfig,
} from '@labre/affine/blocks/database';
import type { PropertyMetaConfig, TypeInstance } from '@labre/affine/data-view';
import { type DatabaseBlockModel, NoteDisplayMode } from '@labre/affine/model';
import {
  type DataSourcePickerDatabase,
  DataSourcePickerExtension,
  type DataSourcePickerService,
  type DataSourcePickerUnreadableView,
  type DataSourcePickerUnreadableViewActions,
} from '@labre/affine/shared/services';
import { type ExtensionType, type Store, Text } from '@labre/store';
import { type ReadonlySignal, signal } from '@preact/signals-core';
import { userEvent } from '@vitest/browser/context';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { setupEditor } from '../utils/setup.js';

/**
 * GUARD — the host's actions under a view whose source cannot be read
 * (issue #758, ADR 0035 amendment of 2026-12-09), in a real editor with the
 * `core-database` bundle: the Labre product owner decided (2026-11-25) that
 * a view whose source was deleted invites to pick another source or to
 * create one, and the host restores a source in the trash.
 *
 * What it would have caught:
 * - the host's buttons not drawn under "Source in the trash", drawn inside
 *   the live region, or beside a second one; its hint not replacing the
 *   library's; a write (Yjs update, undo step) on mounting them;
 * - a `run` not reached by a click or by Enter from the keyboard, or not
 *   handed its button;
 * - `pick` not listing the block's database's sources on the button, or a pick not
 *   re-pointing the view in one undo step;
 * - a button on a read-only document; a signal flip not redrawing;
 *   a third action drawn; the host asked again on a redraw (a flip, a
 *   read-only toggle and back);
 * - the focus lost to the body when a keyboard `pick` lands;
 * - a missing source under `requireSource` keeping "Connect a source"
 *   beside the host's actions, or losing it when the host answers `null`.
 */

const PLAN = 'host:plan';

let sources: Record<string, HostedSource | HostedSourceUnavailable> = {};

class KeyedSource extends HostedDataSourceBase {
  private column(id: string) {
    return this.schema$.value?.props.columns$.value.find(c => c.id === id);
  }
  protected getRows(): string[] {
    return this.source$.value?.rows.value ?? [];
  }
  protected getProperties(): string[] {
    return this.schema$.value?.props.columns$.value.map(c => c.id) ?? [];
  }
  protected getCellValue(rowId: string, propertyId: string): unknown {
    return this.column(propertyId)?.type === 'title' ? rowId : '';
  }
  protected getPropertyType(id: string): string | undefined {
    return this.column(id)?.type;
  }
  protected getPropertyName(id: string): string {
    return this.column(id)?.name ?? '';
  }
  protected getPropertyData(id: string): Record<string, unknown> {
    return this.column(id)?.data ?? {};
  }
  protected getPropertyDataType(): TypeInstance | undefined {
    return undefined;
  }
  protected getPropertyMetas(): PropertyMetaConfig[] {
    return [];
  }
  cellValueChange(): void {}
  rowAdd(): string {
    return '';
  }
  rowDelete(): void {}
  rowMove(): void {}
  propertyAdd(): string | undefined {
    return undefined;
  }
  propertyDelete(): void {}
  propertyDuplicate(): string | undefined {
    return undefined;
  }
  propertyDataSet(): void {}
  propertyMetaGet(type: string): PropertyMetaConfig | undefined {
    return type === 'title' ? hostedTitleColumnConfig : undefined;
  }
  propertyNameSet(): void {}
  propertyTypeSet(): void {}
  protected getNormalPropertyAndIndex() {
    return undefined;
  }
}

const hostSources: ExtensionType = {
  setup: di => {
    di.override(DatabaseDataSourceProvider, () => ({
      createDataSource: (model, init) => {
        const source = new KeyedSource(
          model,
          (sourceId, databaseId) =>
            sources[`${databaseId}/${sourceId ?? 'src-a'}`] ?? null
        );
        init?.(source as never);
        return source;
      },
    }));
  },
};

const LIST: DataSourcePickerDatabase[] = [
  {
    id: PLAN,
    title: 'Plan',
    sources: [
      { id: 'src-a', title: 'Projects' },
      { id: 'src-b', title: 'Risks' },
    ],
  },
];

function pickerWith(
  answer$: ReadonlySignal<DataSourcePickerUnreadableViewActions | null>,
  extra: Partial<DataSourcePickerService> = {}
) {
  const asked = vi.fn((_view: DataSourcePickerUnreadableView) => answer$);
  return {
    asked,
    extension: DataSourcePickerExtension({
      list: () => signal(LIST),
      unreadableViewAction: asked,
      ...extra,
    }),
  };
}

const settle = async () => {
  await wait(100);
  for (let i = 0; i < 4; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};

let cleanup: (() => void) | undefined;

afterEach(() => {
  for (const layer of document.querySelectorAll(
    'body > [data-range-sync-exclude]'
  )) {
    layer.remove();
  }
  cleanup?.();
  cleanup = undefined;
  sources = {};
});

function addSource(doc: Store, hidden: string, key: string, title: string) {
  const id = key.split('/')[1]!;
  const schemaId = doc.addBlock(
    'affine:database',
    {
      title: new Text(title),
      columns: [{ id: `${id}-name`, type: 'title', name: 'Name', data: {} }],
    } as never,
    hidden
  );
  sources[key] = {
    schema: doc.getModelById(schemaId) as DatabaseBlockModel,
    rows: signal([`${title} row`]),
  };
}

/** A database whose one view reads `src-a` of Plan, and Plan's `src-b`. */
function writeDatabase() {
  const doc = window.doc;
  const hidden = doc.addBlock(
    'affine:note',
    { displayMode: NoteDisplayMode.EdgelessOnly },
    doc.root!.id
  );
  addSource(doc, hidden, `${PLAN}/src-a`, 'Projects');
  addSource(doc, hidden, `${PLAN}/src-b`, 'Risks');
  const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
  const id = doc.addBlock(
    'affine:database',
    {
      title: new Text('Plan'),
      columns: [],
      externalSourceId: PLAN,
      views: [
        {
          id: 'v1',
          name: 'Board of work',
          mode: 'table',
          filter: { type: 'group', op: 'and', conditions: [] },
          sourceId: 'src-a',
          columns: [],
        },
      ],
    } as never,
    noteId
  );
  doc.captureSync();
  doc.resetHistory();
  return doc.getModelById(id) as DatabaseBlockModel;
}

const blockOf = (model: DatabaseBlockModel) =>
  document.querySelector<DatabaseBlockComponent>(
    `affine-database[data-block-id="${model.id}"]`
  )!;

const byTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

const restore = vi.fn();

const TRASHED_ACTIONS: DataSourcePickerUnreadableViewActions = {
  hint: 'Restaurez la source, ou choisissez-en une autre.',
  actions: [
    { kind: 'run', label: 'Restaurer la source', run: restore },
    { kind: 'pick', label: 'Choisir une source' },
  ],
};

describe("the host's actions under an unreadable view (#758)", () => {
  test('a source in the trash: the host hint and buttons under the one status, nothing written', async () => {
    const answer$ = signal<DataSourcePickerUnreadableViewActions | null>(
      TRASHED_ACTIONS
    );
    const { asked, extension } = pickerWith(answer$);
    cleanup = await setupEditor('page', [hostSources, extension]);
    const model = writeDatabase();
    sources[`${PLAN}/src-a`] = { unavailable: 'trashed' };
    const space = window.doc.doc.spaceDoc;
    let updates = 0;
    const onUpdate = () => updates++;
    space.on('update', onUpdate);
    await settle();
    space.off('update', onUpdate);

    expect(asked).toHaveBeenCalledWith(
      expect.objectContaining({
        databaseId: PLAN,
        sourceId: 'src-a',
        viewId: 'v1',
        blockId: model.id,
        reason: 'trashed',
      })
    );
    const notice = blockOf(model).querySelector<HTMLElement>(
      '[data-testid="database-source-trashed"]'
    )!;
    expect(notice).not.toBeNull();
    const statuses = notice.querySelectorAll('[role="status"]');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]!.textContent).toContain('Source in the trash');
    expect(statuses[0]!.textContent).toContain('Restaurez la source');
    expect(statuses[0]!.querySelector('data-view-component-button')).toBe(null);
    const buttons = [
      ...notice.querySelectorAll<HTMLElement>('data-view-component-button'),
    ];
    expect(buttons.map(b => b.textContent?.trim())).toEqual([
      'Restaurer la source',
      'Choisir une source',
    ]);
    expect(buttons[0]!.hasAttribute('aria-haspopup')).toBe(false);
    expect(buttons[1]!.getAttribute('aria-haspopup')).toBe('menu');
    expect(updates).toBe(0);
    expect(window.doc.canUndo).toBe(false);

    // `run` from the keyboard: Tab-focused, Enter clicks it.
    buttons[0]!.focus();
    await userEvent.keyboard('{Enter}');
    expect(restore).toHaveBeenCalledWith(buttons[0]);
  });

  test('"pick" lists the sources on the button, re-points the view in one undo step, and the focus survives a late answer', async () => {
    const answer$ = signal<DataSourcePickerUnreadableViewActions | null>(
      TRASHED_ACTIONS
    );
    let later: (() => void) | undefined;
    cleanup = await setupEditor('page', [
      hostSources,
      pickerWith(answer$, {
        placeView: request => {
          later = () => request.place();
        },
      }).extension,
    ]);
    const model = writeDatabase();
    sources[`${PLAN}/src-a`] = { unavailable: 'trashed' };
    await settle();
    // From the keyboard: the focus must survive the button's removal.
    byTestId('database-source-action-pick')!.focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(byTestId('database-unreadable-pick')).not.toBeNull();
    byTestId('data-source-picker-source-src-b')!.click();
    await settle();
    // The host answers after the menu closed (a dialog of its own): the
    // notice, and the button the menu gave the focus back to, go only now.
    expect(byTestId('database-source-trashed')).not.toBeNull();
    later!();
    await settle();
    await vi.waitFor(() =>
      expect(
        document.activeElement?.hasAttribute('data-view-focus-fallback')
      ).toBe(true)
    );
    expect(blockOf(model).contains(document.activeElement)).toBe(true);

    expect((model.props.views[0] as { sourceId?: string }).sourceId).toBe(
      'src-b'
    );
    expect(byTestId('database-source-trashed')).toBeNull();
    expect(blockOf(model).textContent).toContain('Risks row');
    window.doc.undo();
    await settle();
    expect((model.props.views[0] as { sourceId?: string }).sourceId).toBe(
      'src-a'
    );
    expect(window.doc.canUndo).toBe(false);
  });

  test('never on a read-only document; a flip redraws; a third action is not drawn', async () => {
    const answer$ = signal<DataSourcePickerUnreadableViewActions | null>(null);
    const { asked, extension } = pickerWith(answer$);
    cleanup = await setupEditor('page', [hostSources, extension]);
    const model = writeDatabase();
    sources[`${PLAN}/src-a`] = { unavailable: 'trashed' };
    await settle();
    const notice = () =>
      blockOf(model).querySelector<HTMLElement>(
        '[data-testid="database-source-trashed"]'
      )!;
    expect(notice().getAttribute('role')).toBe('status');
    expect(notice().querySelector('data-view-component-button')).toBe(null);

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    answer$.value = {
      actions: [
        ...TRASHED_ACTIONS.actions,
        { kind: 'run', label: 'Third', run: vi.fn() },
      ],
    };
    await settle();
    expect(
      notice().querySelectorAll('data-view-component-button')
    ).toHaveLength(2);
    expect(notice().textContent).not.toContain('Third');
    warn.mockRestore();

    window.doc.readonly = true;
    await settle();
    expect(notice().querySelector('data-view-component-button')).toBe(null);
    expect(notice().getAttribute('role')).toBe('status');
    window.doc.readonly = false;
    await settle();
    expect(
      notice().querySelectorAll('data-view-component-button')
    ).toHaveLength(2);
    // Asked once for this view and state, whatever redrew the notice.
    expect(asked).toHaveBeenCalledTimes(1);
  });

  test('a missing source under requireSource: the host actions replace "Connect a source", null gives it back', async () => {
    const answer$ = signal<DataSourcePickerUnreadableViewActions | null>({
      actions: [
        { kind: 'pick', label: 'Choisir une source' },
        { kind: 'create', label: 'Créer une source' },
      ],
    });
    const createSource = vi.fn(async () => null);
    const { asked, extension } = pickerWith(answer$, {
      requireSource: true,
      createSource,
    });
    cleanup = await setupEditor('page', [hostSources, extension]);
    const model = writeDatabase();
    delete sources[`${PLAN}/src-a`];
    await settle();
    expect(asked).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'missing', viewId: 'v1' })
    );
    expect(byTestId('database-source-required')).not.toBeNull();
    expect(byTestId('database-source-required-connect')).toBeNull();
    expect(byTestId('database-source-action-pick')).not.toBeNull();
    byTestId('database-source-action-create')!.click();
    await vi.waitFor(() => expect(createSource).toHaveBeenCalledWith(PLAN));

    answer$.value = null;
    await settle();
    expect(byTestId('database-source-action-pick')).toBeNull();
    expect(byTestId('database-source-required-connect')).not.toBeNull();
    expect(model.props.views).toHaveLength(1);
  });
});
