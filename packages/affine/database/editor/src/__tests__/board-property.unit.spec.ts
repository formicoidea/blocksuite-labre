/**
 * GUARD — a board over a source with nothing but text to group by makes the
 * property it needs (ADR 0035, amendment of 2026-12-25), by every gesture that
 * puts a board on a hosted source. The native gestures are held by
 * `integration-test/…/page/database-board-property.spec.ts`.
 *
 * What it would have caught:
 * - a board connected, inserted, added, moved, imported or re-pointed that is
 *   grouped by title, or turned into a table, over a source of text;
 * - the property written in a source that is not loaded, or that refuses it;
 * - a second property when the gesture is made again, or one beside a property
 *   that already groups;
 * - its name or options in English for an author of another language.
 */
import {
  connectDatabaseToSource,
  DatabaseDataSourceProvider,
  EditorHostKey,
  HostedDataSourceBase,
  type HostedSource,
  insertLinkedDatabaseView,
  moveDatabaseIntoSource,
  reconnectDatabaseView,
} from '@labre/affine-database-block';
import {
  type AddViewMenuContext,
  type PropertyMetaConfig,
  type TypeInstance,
} from '@labre/affine-database-engine';
import { propertyPresets } from '@labre/affine-database-engine/property-presets';
import {
  type ColumnDataType,
  type DatabaseBlockModel,
  DatabaseBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  FeatureFlagService,
  TranslationProvider,
} from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';
import { Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { signal } from '@preact/signals-core';
import { expect, test } from 'vitest';

import { addViewOnSource } from '../view-bar/add-view-on-source.js';
import { changeViewSource } from '../view-transfer/change-source.js';
import { addImportedView } from '../view-transfer/import-view.js';

const METAS = {
  title: propertyPresets.textPropertyConfig,
  text: propertyPresets.textPropertyConfig,
  select: propertyPresets.selectPropertyConfig,
  number: propertyPresets.numberPropertyConfig,
} as unknown as Record<string, PropertyMetaConfig>;

const FRENCH: Record<string, string> = {
  'com.labre.data-view.board-property.name': 'Statut',
  'com.labre.data-view.board-property.to-do': 'À faire',
  'com.labre.data-view.board-property.in-progress': 'En cours',
  'com.labre.data-view.board-property.done': 'Terminé',
};

type HostState = 'open' | 'loading' | 'loading-bare' | 'refuses';

/** A host whose sources live in a document of their own. */
class HostSource extends HostedDataSourceBase {
  state: HostState = 'open';
  /** How many properties it was asked for, whoever asked. */
  static asked = 0;
  private get columns(): ColumnDataType[] {
    return this.schema$.value?.props.columns$.value ?? [];
  }
  private column(id: string) {
    return this.columns.find(column => column.id === id);
  }
  protected getRows(): string[] {
    return [];
  }
  /** Not loaded, it lists a title, as a fixed property, or nothing. */
  protected getProperties(): string[] {
    if (this.schema$.value) return this.columns.map(({ id }) => id);
    return this.state === 'loading' ? ['title'] : [];
  }
  protected getCellValue(): unknown {
    return undefined;
  }
  protected getPropertyType(id: string): string | undefined {
    return id === 'title' ? 'title' : this.column(id)?.type;
  }
  protected getPropertyName(id: string): string {
    return this.column(id)?.name ?? '';
  }
  protected getPropertyData(id: string): Record<string, unknown> {
    return this.column(id)?.data ?? {};
  }
  protected getPropertyDataType(id: string): TypeInstance | undefined {
    return METAS[this.getPropertyType(id) ?? '']?.config.jsonValue.type({
      data: this.getPropertyData(id),
      dataSource: this,
    });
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
  propertyAdd(
    _position: unknown,
    ops?: { type?: string; name?: string }
  ): string | undefined {
    HostSource.asked++;
    const schema = this.schema$.peek();
    schema?.store.captureSync();
    if (this.state !== 'open' || !schema) return undefined;
    const id = `made-${schema.props.columns.length}`;
    schema.store.updateBlock(schema, {
      columns: [
        ...schema.props.columns,
        { id, type: ops?.type ?? '', name: ops?.name ?? '', data: {} },
      ],
    });
    return id;
  }
  propertyDelete(): void {}
  propertyDuplicate(): string | undefined {
    return undefined;
  }
  propertyDataSet(id: string, data: Record<string, unknown>): void {
    const schema = this.schema$.peek()!;
    schema.store.captureSync();
    schema.store.updateBlock(schema, {
      columns: schema.props.columns.map(column =>
        column.id === id ? { ...column, data } : column
      ),
    });
  }
  override propertyMetaGet(type: string): PropertyMetaConfig | undefined {
    return METAS[type];
  }
  propertyNameSet(): void {}
  propertyTypeSet(): void {}
  protected getNormalPropertyAndIndex() {
    return undefined;
  }
}

function openDocument(id: string) {
  const collection = new TestWorkspace({
    id,
    idGenerator: createAutoIncrementIdGenerator(),
  });
  collection.meta.initialize();
  const doc = collection.createDoc(id);
  doc.load();
  const store = doc.getStore({
    extensions: [
      RootBlockSchemaExtension,
      NoteBlockSchemaExtension,
      ParagraphBlockSchemaExtension,
      DatabaseBlockSchemaExtension,
      FeatureFlagService,
    ],
  });
  const root = store.addBlock('affine:page', { title: new Text('Page') });
  return { store, note: store.addBlock('affine:note', {}, root) };
}

function setup(
  state: HostState = 'open',
  extra: ColumnDataType[] = [],
  oneDocument = false
) {
  const page = openDocument('page');
  const host = oneDocument ? page : openDocument('host');
  const source = (id: string, columns: unknown[]): HostedSource => ({
    schema: host.store.getModelById(
      host.store.addBlock(
        'affine:database',
        { title: new Text(id), columns } as never,
        host.note
      )
    ) as DatabaseBlockModel,
    rows: signal([]),
  });
  const sources: Record<string, HostedSource> = {
    'src-choice': source('Choice', [
      { id: 'c-name', type: 'title', name: 'Name', data: {} },
      { id: 'c-kind', type: 'select', name: 'Kind', data: { options: [] } },
    ]),
    'src-text': source('Text', [
      { id: 't-name', type: 'title', name: 'Name', data: {} },
      { id: 't-note', type: 'text', name: 'Note', data: {} },
      ...extra,
    ]),
  };

  const { store, note } = page;
  const line = store.addBlock('affine:paragraph', {}, note);
  const add = (props: object) =>
    store.getModelById(
      store.addBlock('affine:database', props as never, note)
    ) as DatabaseBlockModel;
  const board = { name: 'Board', mode: 'kanban' };
  const native = add({ views: [{ id: 'n1', ...board }] });
  const linked = add({
    externalSourceId: 'host:plan',
    views: [
      {
        id: 'v1',
        ...board,
        sourceId: 'src-choice',
        groupBy: { type: 'groupBy', columnId: 'c-kind', name: 'select' },
      },
      { id: 'v2', name: 'Table', mode: 'table', sourceId: 'src-text' },
    ],
  });
  store.resetHistory();

  const std = {
    store,
    getOptional: (id: unknown) => {
      if (id === DatabaseDataSourceProvider) return { createDataSource };
      if (id === TranslationProvider)
        return { t: (key: string) => FRENCH[key] };
      return null;
    },
  } as unknown as BlockStdScope;
  const createDataSource = (model: DatabaseBlockModel) => {
    const created = new HostSource(model, id =>
      id === 'src-text' && state.startsWith('loading')
        ? { unavailable: 'loading' }
        : (sources[id ?? 'src-choice'] ?? null)
    );
    created.state = state;
    created.serviceSet(EditorHostKey, { std } as never);
    return created;
  };
  const dataSource = createDataSource(linked);
  dataSource.viewManager.setCurrentView('v1');

  return {
    std,
    store,
    line: store.getModelById(line)!,
    native,
    dataSource,
    columns: () => sources['src-text']!.schema.props.columns,
    /** Every board of the page that reads the source of text. */
    onText: () =>
      store
        .getModelsByFlavour('affine:database')
        .flatMap(model => (model as DatabaseBlockModel).props.views)
        .filter(view => view.sourceId === 'src-text' && view.id !== 'v2'),
  };
}

const PLAN = { database: { id: 'host:plan', title: 'Plan' } };
const onText = { ...PLAN, sourceId: 'src-text' };

const GESTURES: Record<string, (page: ReturnType<typeof setup>) => unknown> = {
  'a linked view inserted': ({ std, line }) =>
    insertLinkedDatabaseView(std, {
      ...onText,
      after: line,
      viewType: 'kanban',
    }),
  'a database connected': ({ std, native }) =>
    connectDatabaseToSource(std, native, onText),
  'a database moved into a source': ({ std, native }) =>
    moveDatabaseIntoSource(std, native, onText),
  'a view reconnected': ({ std, dataSource }) =>
    reconnectDatabaseView(std, dataSource.hostModel, {
      ...onText,
      viewId: 'v1',
    }),
  'a view added on another source': ({ std, dataSource }) => {
    const { viewManager } = dataSource;
    addViewOnSource(
      {
        std,
        dataSource,
        viewManager,
        addView: type => viewManager.viewAdd(type),
      } satisfies AddViewMenuContext,
      dataSource,
      'kanban',
      'src-text'
    );
  },
  'a view added on the current source': page => {
    page.dataSource.viewManager.setCurrentView('v2');
    GESTURES['a view added on another source']!(page);
  },
  'a view whose source changes': ({ dataSource }) =>
    changeViewSource(dataSource, 'v1', 'src-text', 'existing'),
  'a view imported': ({ dataSource }) => {
    dataSource.viewManager.setCurrentView('v2');
    addImportedView(dataSource, 'src-text', {
      view: { mode: 'kanban' },
      properties: [],
      mapping: {},
    });
  },
};
const each = Object.entries(GESTURES);

test.each(each)('%s: the board makes its property, once', (_, gesture) => {
  const page = setup();
  gesture(page);
  const made = page.columns().slice(2);
  expect(made).toEqual([
    {
      id: 'made-2',
      type: 'select',
      name: 'Statut',
      data: {
        options: ['À faire', 'En cours', 'Terminé'].map((value, i) => ({
          group: ['todo', 'doing', 'done'][i],
          id: expect.any(String),
          value,
          color: expect.stringContaining('chip'),
        })),
      },
    },
  ]);
  const grouped = {
    mode: 'kanban',
    groupBy: { type: 'groupBy', columnId: 'made-2', name: 'select' },
  };
  expect(page.onText()).toMatchObject([grouped]);

  // The page takes its view back; the source, another document, keeps what it
  // was given, and the gesture made again finds it.
  page.store.undo();
  expect(page.onText()).toEqual([]);
  expect(page.store.history.undoManager.undoStack).toHaveLength(0);
  expect(page.columns().slice(2)).toEqual(made);
  gesture(page);
  expect(page.columns().slice(2)).toEqual(made);
  expect(page.onText()).toMatchObject([grouped]);
});

test.each(each)('%s: a refused property leaves a title board', (_, gesture) => {
  const page = setup('refuses');
  gesture(page);
  expect(page.columns()).toHaveLength(2);
  expect(page.onText()).toMatchObject([
    { mode: 'kanban', groupBy: { columnId: 't-name' } },
  ]);
});

test.each(each)('%s: nothing is made next to a number', (_, gesture) => {
  const cost = { id: 't-cost', type: 'number', name: 'Cost', data: {} };
  const page = setup('open', [cost]);
  gesture(page);
  expect(page.columns()).toHaveLength(3);
  expect(page.onText()).toMatchObject([
    { mode: 'kanban', groupBy: { columnId: 't-cost' } },
  ]);
});

test('a host that keeps its sources in the page: one step for both', () => {
  const page = setup('open', [], true);
  GESTURES['a view added on the current source']!(page);
  expect(page.columns()).toHaveLength(3);
  expect(page.store.history.undoManager.undoStack).toHaveLength(1);
  page.store.undo();
  expect(page.columns()).toHaveLength(2);
  expect(page.onText()).toEqual([]);
});

test.each(
  (['loading', 'loading-bare'] as const).flatMap(state =>
    each
      // The bar adds nothing next to a view that lists no property at all.
      .filter(
        ([name]) => state === 'loading' || !name.endsWith('current source')
      )
      .map(([name, gesture]) => [name, state, gesture] as const)
  )
)('%s: nothing is made in a source %s', (_, state, gesture) => {
  const page = setup(state);
  HostSource.asked = 0;
  gesture(page);
  expect(HostSource.asked).toBe(0);
  expect(page.columns()).toHaveLength(2);
  for (const view of page.onText()) {
    expect(JSON.stringify(view)).not.toMatch(/made-|c-kind/);
  }
});
