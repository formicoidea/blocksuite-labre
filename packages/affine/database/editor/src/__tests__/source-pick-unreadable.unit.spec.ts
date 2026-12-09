/**
 * GUARD — "Source" in the settings of a view whose source cannot be read
 * (issue #831): the resolver answers `null` or `{ unavailable }`, so the
 * data source has no properties (`sourceMissing$`). The entry stays offered
 * (it re-points the view, as "Connect a source" and #758's `pick` do), but
 * a pick cannot remap the view from properties nobody can read.
 *
 * What it would have caught:
 * - the pick going through `changeViewSource`, whose remap starts from the
 *   current source's properties: none, so every column, filter, sort and
 *   the grouping were dropped and the view kept only what no property
 *   names, a view the new source's defaults never rebuilt;
 * - the unreadable view rebuilt any other way than `reconnectDatabaseView`
 *   rebuilds it ("Connect a source", #758's `pick`): same stored view;
 * - the same for a source created from the search ("Create source");
 * - more than one undo step, a write on a read-only page, or the
 *   `DatabaseViewSourceChanged` event lost on the way;
 * - a readable view no longer remapped (`changeViewSource` unchanged).
 */
import {
  DatabaseDataSourceProvider,
  HostedDataSourceBase,
  type HostedSource,
  type HostedSourceUnavailable,
  reconnectDatabaseView,
} from '@labre/affine-database-block';
import {
  effects as contextMenuEffects,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import type { InsertToPosition } from '@labre/affine-shared/utils';
import {
  type DatabaseBlockModel,
  DatabaseBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  type DataSourcePickerDatabase,
  DataSourcePickerProvider,
  type DataSourcePickerService,
} from '@labre/affine-shared/services';
import {
  type DataSourceBase,
  DataViewEventTraceKey,
  type PropertyMetaConfig,
  type TypeInstance,
} from '@labre/affine-database-engine';
import type { BlockStdScope } from '@labre/std';
import { type Store, Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

import {
  changeSourceTarget,
  popChangeSourcePicker,
} from '../view-settings/source-entry.js';

beforeAll(() => {
  if (!customElements.get('affine-menu')) contextMenuEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
});

type Answer = HostedSource | HostedSourceUnavailable | null;
type Resolve = (sourceId: string | undefined) => Answer;

/** A host source reading the current view's schema block (labre ADR-0046 by shape). */
class SchemaSource extends HostedDataSourceBase {
  private column(id: string) {
    return this.schema$.value?.props.columns$.value.find(c => c.id === id);
  }
  protected getRows(): string[] {
    return [];
  }
  protected getProperties(): string[] {
    return this.schema$.value?.props.columns$.value.map(c => c.id) ?? [];
  }
  protected getCellValue(): unknown {
    return undefined;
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
  rowAdd(_pos: InsertToPosition | number): string {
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
  propertyMetaGet(): PropertyMetaConfig | undefined {
    return undefined;
  }
  propertyNameSet(): void {}
  propertyTypeSet(): void {}
  protected getNormalPropertyAndIndex() {
    return undefined;
  }
}

const ref = (name: string) => ({ type: 'ref', name });
const condition = (name: string, fn: string, value: unknown) => ({
  type: 'filter',
  left: ref(name),
  function: fn,
  args: [{ type: 'literal', value }],
});

const COST_WIDTH = 120;
const COST_FLOOR = 10;

const PLAN: DataSourcePickerDatabase = {
  id: 'host:plan',
  title: 'Plan',
  sources: [
    { id: 'src-a', title: 'Projects' },
    { id: 'src-b', title: 'Risks' },
  ],
};

/**
 * A hosted database whose view `v1` reads `current`, with columns, a
 * filter, a sort and a grouping on the Projects source's properties. The
 * resolver answers `gone` for `src-a` when given, so the same view is
 * readable or not.
 */
function setup(gone?: Answer | 'readable') {
  const collection = new TestWorkspace({
    id: 'test-collection',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  collection.meta.initialize();
  const yDoc = collection.createDoc('doc-source-pick-unreadable');
  yDoc.load();
  const store = yDoc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
    ],
  });
  const rootId = store.addBlock('affine:page', { title: new Text('Plan') });
  const noteId = store.addBlock('affine:note', {}, rootId);
  const schema = (title: string, columns: unknown[]) =>
    store.getModelById(
      store.addBlock(
        'affine:database',
        { title: new Text(title), columns } as never,
        noteId
      )
    ) as DatabaseBlockModel;
  const projects = schema('Projects', [
    { id: 'a-name', type: 'title', name: 'Name', data: {} },
    {
      id: 'a-status',
      type: 'select',
      name: 'Status',
      data: { options: [{ id: 'a-todo', value: 'Todo', color: 'blue' }] },
    },
    { id: 'a-cost', type: 'number', name: 'Cost', data: {} },
  ]);
  const risks = schema('Risks', [
    { id: 'b-name', type: 'title', name: 'Name', data: {} },
    {
      id: 'b-status',
      type: 'select',
      name: 'Status',
      data: { options: [{ id: 'b-todo', value: 'Todo', color: 'blue' }] },
    },
  ]);
  const hostId = store.addBlock(
    'affine:database',
    {
      title: new Text('Plan'),
      columns: [],
      externalSourceId: 'host:plan',
      views: [
        {
          id: 'v1',
          name: 'Projects table',
          mode: 'table',
          sourceId: 'src-a',
          columns: [
            { id: 'a-name', hide: false },
            { id: 'a-status', hide: false },
            { id: 'a-cost', hide: false, width: COST_WIDTH },
          ],
          filter: {
            type: 'group',
            op: 'and',
            conditions: [
              condition('a-cost', 'greatThan', COST_FLOOR),
              condition('a-status', 'isOneOf', ['a-todo']),
            ],
          },
          sort: { sortBy: [{ ref: ref('a-cost'), desc: true }] },
          groupBy: { type: 'groupBy', columnId: 'a-status', name: 'select' },
          header: { titleColumn: 'a-name' },
        },
      ],
    } as never,
    noteId
  );
  const host = store.getModelById(hostId) as DatabaseBlockModel;
  const sources: Record<string, Answer> = {
    'src-a':
      gone === undefined || gone === 'readable'
        ? { schema: projects, rows: signal([]) }
        : gone,
    'src-b': { schema: risks, rows: signal([]) },
  };
  const resolve: Resolve = sourceId => sources[sourceId ?? ''] ?? null;
  const createSource = vi.fn(async () => {
    sources['src-new'] = { schema: risks, rows: signal([]) };
    return { id: 'src-new', title: 'Budget' };
  });
  const picker: DataSourcePickerService = {
    list: () => signal([PLAN]),
    createSource,
  };
  const provider: DatabaseDataSourceProvider = {
    createDataSource: (
      model: DatabaseBlockModel,
      init?: (ds: DataSourceBase) => void
    ) => {
      const created = new SchemaSource(model, resolve);
      init?.(created);
      return created;
    },
  };
  const services = new Map<unknown, unknown>([
    [DataSourcePickerProvider, picker],
    [DatabaseDataSourceProvider, provider],
  ]);
  const std = {
    store,
    getOptional: (id: unknown) => services.get(id) ?? null,
  } as unknown as BlockStdScope;
  const trace = vi.fn();
  const dataSource = new SchemaSource(host, resolve);
  dataSource.serviceSet(DataViewEventTraceKey, trace);
  dataSource.serviceSet(DataSourcePickerProvider, picker);
  dataSource.viewManager.setCurrentView('v1');
  store.resetHistory();
  return { store, host, std, dataSource, trace, createSource, sources };
}

const storedView = (host: DatabaseBlockModel) =>
  JSON.parse(JSON.stringify(host.props.views[0])) as Record<string, unknown>;

const undoSteps = (store: Store) => store.history.undoManager.undoStack.length;

const frame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

const byTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** Open "Source" on `v1` the way the view settings do. */
async function openSource(ctx: ReturnType<typeof setup>) {
  const view = {
    id: 'v1',
    readonly$: signal(false),
    shownAsFallback$: signal(false),
  };
  const change = changeSourceTarget(ctx.std, ctx.dataSource, view);
  expect(change).toBeDefined();
  const anchor = document.createElement('div');
  document.body.append(anchor);
  popChangeSourcePicker(
    ctx.std,
    popupTargetFromElement(anchor),
    change!,
    () => {}
  );
  await frame();
}

/** What "Connect a source" writes for the same view on a twin document. */
function reconnected(gone: Answer, sourceId = 'src-b') {
  const twin = setup(gone);
  // The source the host created on the gesture, known to the twin too.
  twin.sources['src-new'] = twin.sources['src-b']!;
  twin.store.captureSync();
  expect(
    reconnectDatabaseView(twin.std, twin.host, {
      database: { id: 'host:plan' },
      sourceId,
      viewId: 'v1',
    })
  ).toBe(true);
  return storedView(twin.host);
}

const UNREADABLE: [string, Answer][] = [
  ['missing (null)', null],
  ['unavailable (unshared)', { unavailable: 'unshared' }],
];

describe('"Source" on a view whose source cannot be read (#831)', () => {
  test.each(UNREADABLE)('%s: the entry stays offered', async (_label, gone) => {
    const ctx = setup(gone);
    expect(ctx.dataSource.sourceMissing$.value).toBe(true);
    await openSource(ctx);
    expect(byTestId('data-source-picker-source-src-b')).not.toBeNull();
  });

  test.each(UNREADABLE)(
    '%s: a pick rebuilds the view as "Connect a source" does',
    async (_label, gone) => {
      const ctx = setup(gone);
      await openSource(ctx);
      byTestId('data-source-picker-source-src-b')!.click();
      const view = storedView(ctx.host);
      expect(view).toEqual(reconnected(gone));
      expect(view).toMatchObject({
        id: 'v1',
        name: 'Projects table',
        mode: 'table',
        sourceId: 'src-b',
      });
      // Rebuilt over the new source, not a remap from nothing: no property
      // of the unreadable source is left (HEAD kept its title column), the
      // title column is the new source's.
      const text = JSON.stringify(view);
      for (const id of ['a-name', 'a-status', 'a-cost']) {
        expect(text).not.toContain(id);
      }
      expect(view.header).toMatchObject({ titleColumn: 'b-name' });
      expect(undoSteps(ctx.store)).toBe(1);
      expect(ctx.trace).toHaveBeenCalledOnce();
      expect(ctx.trace).toHaveBeenCalledWith('DatabaseViewSourceChanged', {
        source: 'existing',
        viewId: 'v1',
        viewType: 'table',
      });
    }
  );

  test('a source created from the search rebuilds the view too', async () => {
    const ctx = setup(null);
    await openSource(ctx);
    const search = byTestId(
      'data-source-picker'
    )!.querySelector<HTMLInputElement>('input.affine-menu-search')!;
    search.value = 'Budget';
    search.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await frame();
    byTestId('data-source-picker-new-source-typed')!.click();
    await vi.waitFor(() =>
      expect(storedView(ctx.host).sourceId).toBe('src-new')
    );
    expect(ctx.createSource).toHaveBeenCalledWith('host:plan', 'Budget');
    const view = storedView(ctx.host);
    expect(view).toEqual(reconnected(null, 'src-new'));
    expect(ctx.trace).toHaveBeenCalledWith('DatabaseViewSourceChanged', {
      source: 'new',
      viewId: 'v1',
      viewType: 'table',
    });
  });

  test('writes nothing on a read-only page', async () => {
    const ctx = setup(null);
    await openSource(ctx);
    const before = storedView(ctx.host);
    ctx.store.readonly = true;
    byTestId('data-source-picker-source-src-b')!.click();
    ctx.store.readonly = false;
    expect(storedView(ctx.host)).toEqual(before);
    expect(undoSteps(ctx.store)).toBe(0);
    expect(ctx.trace).not.toHaveBeenCalled();
  });

  test('a readable view is still remapped (changeViewSource)', async () => {
    const ctx = setup('readable');
    await openSource(ctx);
    byTestId('data-source-picker-source-src-b')!.click();
    const view = storedView(ctx.host);
    expect(view.sourceId).toBe('src-b');
    expect(view.columns).toEqual([
      { id: 'b-name', hide: false },
      { id: 'b-status', hide: false },
    ]);
    expect(view.groupBy).toEqual({
      type: 'groupBy',
      columnId: 'b-status',
      name: 'select',
    });
  });
});
