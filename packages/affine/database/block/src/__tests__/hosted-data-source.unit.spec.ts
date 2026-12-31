import type { DatabaseBlockModel } from '@labre/affine-model';
import type { InsertToPosition } from '@labre/affine-shared/utils';
import type {
  WorkspaceProperty,
  ViewCriteria,
  PersonalCriteria,
  FilterGroup,
  Sort,
  PropertyMetaConfig,
  TypeInstance,
} from '@labre/affine-database-engine';
import {
  KanbanSingleView,
  TableSingleView,
} from '@labre/affine-database-engine/view-presets';
import { propertyPresets } from '@labre/affine-database-engine/property-presets';
import { computed, signal } from '@preact/signals-core';
import { describe, expect, it, vi } from 'vitest';

import {
  ExternalDataSourceBase,
  HostedDataSourceBase,
  type HostedSource,
  type ResolveHostedSource,
} from '../external-data-source.js';
import {
  databaseBlockProperties,
  hostedTextColumnConfig,
  hostedTitleColumnConfig,
} from '../properties/index.js';

/**
 * `HostedDataSourceBase(hostModel, resolveSource)` (ADR 0035 §7, §9e, §9f;
 * issues B1, B2, B15): the views of a block, each reading the source its
 * stored `sourceId` names.
 *
 * What it would have caught:
 * - a 0.48 host source (`extends ExternalDataSourceBase`, `super(model)`)
 *   no longer compiling or no longer reading its own rows;
 * - a view's `sourceId` being ignored by a source that resolves sources, or
 *   honoured by one that does not (the 0.48 behaviour is one implicit
 *   source, whatever a view says);
 * - an unknown source throwing instead of reading as `sourceMissing$`;
 * - anything written to the host block's views while resolving (nothing is
 *   written on load);
 * - a hosted source drawing a skeleton without saying so (`ready` default);
 * - the title of a document row read through `getCellValue` (hence through
 *   the row's document) when the source answers it from its own store;
 * - a hosted source unable to offer a text column: data-view's plain-text
 *   preset is `hide: true` and was not exported, so a host whose values are
 *   plain JSON had no text type to list (ADR 0035 amendment of 2026-10-14);
 *   or that column leaking into the inline database's own types.
 */

type ViewData = { id: string; name: string; mode: string; sourceId?: string };

function hostModel(views: ViewData[]) {
  const views$ = signal(views);
  const write = vi.fn();
  let next: ViewData[] | undefined;
  const transact = (call: () => void) => {
    call();
    if (next) write(next);
    next = undefined;
  };
  const model = {
    props: {
      views$,
      // As a block's: a setting is written on its view, in a transaction.
      get views() {
        return views$.value.map(
          view =>
            new Proxy(view, {
              set: (_, key, value) => {
                next = (next ?? views$.value).map(v =>
                  v.id === view.id ? { ...v, [key]: value } : v
                );
                return true;
              },
            })
        );
      },
    },
  };
  return {
    model: model as unknown as DatabaseBlockModel,
    views$,
    write,
    transact,
  };
}

function schema(id: string): DatabaseBlockModel {
  return { id } as unknown as DatabaseBlockModel;
}

class FakeHostedSource extends HostedDataSourceBase {
  implicitRows = ['implicit-row'];
  documents = false;
  titles: Record<string, string> = {};
  readonly getCellValueSpy = vi.fn(
    (_rowId: string, _propertyId: string): unknown => 'cell'
  );

  override get rowsAreDocuments(): boolean {
    return this.documents;
  }

  protected override titleOf(rowId: string): string | undefined {
    return this.titles[rowId];
  }

  protected getRows(): string[] {
    return this.implicitRows;
  }
  protected getProperties(): string[] {
    return ['title', 'p1'];
  }
  protected getCellValue(rowId: string, propertyId: string): unknown {
    return this.getCellValueSpy(rowId, propertyId);
  }
  protected getPropertyType(propertyId: string): string | undefined {
    return propertyId === 'title' ? 'title' : 'text';
  }
  protected getPropertyName(): string {
    return 'name';
  }
  protected getPropertyData(): Record<string, unknown> {
    return {};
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
  propertyMetaGet(type: string): PropertyMetaConfig | undefined {
    return type === 'title' && this.rowsAreDocuments
      ? hostedTitleColumnConfig
      : undefined;
  }
  propertyNameSet(): void {}
  propertyTypeSet(): void {}
  protected getNormalPropertyAndIndex() {
    return undefined;
  }
}

/** The 0.48 shape, verbatim: one argument, the old name. Compiles or fails the build. */
class Legacy048Source extends ExternalDataSourceBase {
  constructor(model: DatabaseBlockModel) {
    super(model);
  }
  protected getRows(): string[] {
    return ['legacy-row'];
  }
  protected getProperties(): string[] {
    return [];
  }
  protected getCellValue(): unknown {
    return undefined;
  }
  protected getPropertyType(): string | undefined {
    return undefined;
  }
  protected getPropertyName(): string {
    return '';
  }
  protected getPropertyData(): Record<string, unknown> {
    return {};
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
  propertyMetaGet(): PropertyMetaConfig | undefined {
    return undefined;
  }
  propertyNameSet(): void {}
  propertyTypeSet(): void {}
  protected getNormalPropertyAndIndex() {
    return undefined;
  }
}

describe('HostedDataSourceBase: sources (B1)', () => {
  it('keeps the 0.48 name and constructor', () => {
    expect(ExternalDataSourceBase).toBe(HostedDataSourceBase);
    const { model } = hostModel([]);
    const legacy = new Legacy048Source(model);
    expect(legacy.rows$.value).toEqual(['legacy-row']);
    expect(legacy.sourceMissing$.value).toBe(false);
    expect(legacy.schema$.value).toBe(model);
  });

  it('without resolveSource, every view reads the block itself', () => {
    const { model } = hostModel([
      { id: 'v1', name: 'Table', mode: 'table', sourceId: 'elsewhere' },
    ]);
    const source = new FakeHostedSource(model);
    expect(source.rows$.value).toEqual(['implicit-row']);
    expect(source.schema$.value).toBe(model);
    expect(source.sourceMissing$.value).toBe(false);
  });

  it('with resolveSource, each view reads the source it names', () => {
    const { model, write } = hostModel([
      { id: 'v1', name: 'Table', mode: 'table', sourceId: 's1' },
      { id: 'v2', name: 'Board', mode: 'kanban', sourceId: 's2' },
      { id: 'v3', name: 'Old', mode: 'table' },
    ]);
    const sources: Record<string, HostedSource> = {
      s1: { schema: schema('schema-1'), rows: signal(['a', 'b']) },
      s2: { schema: schema('schema-2'), rows: signal(['c']) },
    };
    const resolve = vi.fn<ResolveHostedSource>(id =>
      id === undefined ? (sources.s1 ?? null) : (sources[id] ?? null)
    );
    const source = new FakeHostedSource(model, resolve);

    expect(source.currentSourceId$.value).toBe('s1');
    expect(source.rows$.value).toEqual(['a', 'b']);
    expect(source.schema$.value).toBe(sources.s1?.schema);

    source.viewManager.setCurrentView('v2');
    expect(source.rows$.value).toEqual(['c']);
    expect(source.schema$.value).toBe(sources.s2?.schema);

    // A view stored before 0.49 has no sourceId: the host picks. The
    // second argument is the database (none on this bare model, 2.4).
    source.viewManager.setCurrentView('v3');
    expect(source.rows$.value).toEqual(['a', 'b']);
    expect(resolve).toHaveBeenLastCalledWith(undefined, undefined);

    expect(write).not.toHaveBeenCalled();
  });

  it('an unknown source reads as missing, never throws, writes nothing', () => {
    const views = [
      { id: 'v1', name: 'Table', mode: 'table', sourceId: 'gone' },
    ];
    const { model, write, views$ } = hostModel(views);
    const source = new FakeHostedSource(model, () => null);
    expect(source.sourceMissing$.value).toBe(true);
    expect(source.rows$.value).toEqual([]);
    expect(source.schema$.value).toBe(null);
    expect(write).not.toHaveBeenCalled();
    expect(views$.value).toBe(views);
  });

  it('sourceOf resolves any source for the "+ view" menu (B11), writing nothing', () => {
    const { model, write } = hostModel([
      { id: 'v1', name: 'Table', mode: 'table', sourceId: 's1' },
    ]);
    const s2: HostedSource = { schema: schema('schema-2'), rows: signal([]) };
    const hosted = new FakeHostedSource(model, id => (id === 's2' ? s2 : null));
    expect(hosted.resolvesSources).toBe(true);
    expect(hosted.sourceOf('s2')).toBe(s2);
    expect(hosted.sourceOf('gone')).toBe(null);

    const inline = new FakeHostedSource(model);
    expect(inline.resolvesSources).toBe(false);
    expect(inline.sourceOf('s2')?.schema).toBe(model);
    expect(write).not.toHaveBeenCalled();
  });

  it('follows a source whose rows change', () => {
    const rows = signal(['a']);
    const { model } = hostModel([
      { id: 'v1', name: 'Table', mode: 'table', sourceId: 's1' },
    ]);
    const source = new FakeHostedSource(model, () => ({
      schema: schema('schema-1'),
      rows: computed(() => rows.value),
    }));
    expect(source.rows$.value).toEqual(['a']);
    rows.value = ['a', 'b'];
    expect(source.rows$.value).toEqual(['a', 'b']);
  });
});

describe('HostedDataSourceBase: hydration default (B2)', () => {
  it('is ready unless the source says otherwise', () => {
    const { model } = hostModel([]);
    const source = new FakeHostedSource(model);
    expect(source.cellStatus('r1', 'p1')).toBe('ready');
    expect(source.valuesState$.value.status).toBe('ready');
    expect('retryValues' in source).toBe(false);
  });
});

describe('HostedDataSourceBase: document rows and their titles (B15)', () => {
  it('answers a title from the source store, never through the row', () => {
    const { model } = hostModel([]);
    const source = new FakeHostedSource(model);
    source.documents = true;
    source.titles = { r1: 'Roadmap' };

    expect(source.cellValueGet('r1', 'title')).toBe('Roadmap');
    expect(source.getCellValueSpy).not.toHaveBeenCalledWith('r1', 'title');
    expect(source.cellValueGet('r1', 'p1')).toBe('cell');
    expect(source.propertyMetaGet('title')).toBe(hostedTitleColumnConfig);
  });

  it('reads titles through getCellValue when rows are not documents', () => {
    const { model } = hostModel([]);
    const source = new FakeHostedSource(model);
    source.titles = { r1: 'ignored' };
    expect(source.rowsAreDocuments).toBe(false);
    expect(source.cellValueGet('r1', 'title')).toBe('cell');
  });

  it('draws the hosted title with the plain-text cell, as a fixed title', () => {
    expect(hostedTitleColumnConfig.type).toBe('title');
    expect(hostedTitleColumnConfig.config.fixed).toBeDefined();
    expect(hostedTitleColumnConfig.renderer.cellRenderer).toBe(
      propertyPresets.textPropertyConfig.renderer.cellRenderer
    );
    const raw = hostedTitleColumnConfig.config.rawValue;
    expect(
      raw.toJson({ value: 'Roadmap', data: {}, dataSource: {} as never })
    ).toBe('Roadmap');
    expect(
      raw.fromString({ value: 'New', data: {}, dataSource: {} as never }).value
    ).toBe('New');
  });
});

describe('a hosted text column', () => {
  class TextOfferingSource extends FakeHostedSource {
    protected override getPropertyMetas(): PropertyMetaConfig[] {
      return [hostedTitleColumnConfig, hostedTextColumnConfig];
    }
  }

  it('is offered by "+ property" on a source that lists it', () => {
    const { model } = hostModel([]);
    const source = new TextOfferingSource(model);
    expect(source.propertyMetas$.value.map(m => m.type)).toEqual(['text']);
  });

  it("is data-view's plain-text preset, named as the inline Text", () => {
    const preset = propertyPresets.textPropertyConfig;
    expect(hostedTextColumnConfig.type).toBe('text');
    expect(hostedTextColumnConfig.config.hide).toBe(false);
    expect(hostedTextColumnConfig.config.name).toBe(
      databaseBlockProperties.richTextColumnConfig.config.name
    );
    expect(hostedTextColumnConfig.renderer).toBe(preset.renderer);
    expect(hostedTextColumnConfig.config.jsonValue).toBe(
      preset.config.jsonValue
    );
    expect(hostedTextColumnConfig.create('Notes')).toEqual({
      type: 'text',
      name: 'Notes',
      data: {},
    });
    // The shared preset is left as it was.
    expect(preset.config.hide).toBe(true);
  });

  it("stays out of the inline database's own types", () => {
    expect(
      Object.values(databaseBlockProperties).map(config => config.type)
    ).not.toContain('text');
  });
});

/** ADR 0062: a rollup is the host's to compute, never a view's to write. */
class RollupSource extends FakeHostedSource {
  // A host sets the seam as a field: the base only declares it.
  override relationHost = undefined;

  protected override getPropertyType(propertyId: string): string | undefined {
    return propertyId === 'r' ? 'rollup' : 'relation';
  }
}

describe('relation and rollup columns of a hosted source', () => {
  it('refuses every write of a rollup cell, never of a relation', () => {
    const { model } = hostModel([]);
    const source = new RollupSource(model);
    expect(source.propertyReadonlyGet('r')).toBe(true);
    expect(source.propertyReadonlyGet('p1')).toBe(false);
  });

  it('carries no relation host unless the source sets one', () => {
    const { model } = hostModel([]);
    expect(new FakeHostedSource(model).relationHost).toBeUndefined();
  });

  it('stays out of the inline database’s own types', () => {
    const types = Object.values(databaseBlockProperties).map(c => c.type);
    expect(types).not.toContain('relation');
    expect(types).not.toContain('rollup');
  });
});

/**
 * ADR 0069. Exercise the real presets. A hidden field may constrain a new
 * row, but no gesture may materialize its definition or change another row.
 * The fixture supplies effective criteria directly, independent of storage.
 */
describe('workspace fields in a hosted view', () => {
  const field = 'workspace:91';
  const rule = (name: string, fn: string, ...args: unknown[]) => ({
    type: 'filter',
    left: { type: 'ref', name },
    function: fn,
    args: args.map(value => ({ type: 'literal', value })),
  });

  function setup(
    mode = 'table',
    conditions: unknown[] = [],
    sort = false,
    options: {
      noPort?: boolean;
      noCatalog?: boolean;
      collision?: boolean;
      grouped?: true | 'select' | 'date' | 'number';
    } = {}
  ) {
    const groupType =
      options.grouped === true ? 'multi-select' : options.grouped;
    const data = (id: string, mode: string) => ({
      id,
      mode,
      name: id,
      columns: [{ id: 'title' }, { id: 'p1' }],
      ...(options.grouped
        ? {
            groupBy: {
              type: 'groupBy',
              columnId: 'p1',
              name: groupType === 'date' ? 'date-day' : groupType,
            },
          }
        : {}),
      filter: { type: 'group', op: 'and', conditions },
      ...(sort
        ? {
            sort: {
              sortBy: [{ ref: { type: 'ref', name: field }, desc: false }],
            },
          }
        : {}),
    });
    const { model, views$, write, transact } = hostModel([
      data('first', mode),
      data('other', 'table'),
    ]);
    Object.assign(model, {
      store: { readonly: false, transact },
    });
    write.mockImplementation((next: ViewData[]) => {
      views$.value = next;
    });
    const cells = signal<Record<string, Record<string, unknown>>>({
      a: { [field]: 10 },
      b: { [field]: 2 },
    });
    const catalog = signal<WorkspaceProperty[]>([
      {
        id: field,
        type: 'number',
        name: 'Statut',
        data: {},
        read: row => cells.value[row]?.[field],
      },
    ]);
    const tags = signal<Record<string, string[]>>({
      a: ['A'],
      b: ['A'],
      c: ['A'],
      d: ['A'],
    });
    const single = signal<Record<string, unknown>>(
      groupType === 'date'
        ? { a: +new Date(2026, 1, 1), b: +new Date(2026, 1, 2) }
        : groupType === 'number'
          ? { a: 17, b: 23 }
          : { a: 'A', b: 'A' }
    );
    const initialize = vi.fn(
      (row: string, values: Readonly<Record<string, unknown>>) => {
        cells.value = { ...cells.value, [row]: { ...values } };
      }
    );
    const viewer = signal('one');
    const allowed = signal(true);
    const preferences = signal<Record<string, PersonalCriteria>>({});
    const hidePrivateFilter = signal(false);
    const touched = vi.fn();
    const canShare = vi.fn((_changes: ViewCriteria) => allowed.value);
    class Source extends FakeHostedSource {
      protected override getProperties() {
        return options.collision
          ? ['title', 'p1', field]
          : super.getProperties();
      }
      protected override getPropertyType(id: string) {
        return groupType && id === 'p1' ? groupType : super.getPropertyType(id);
      }
      protected override getPropertyData() {
        return {
          options: ['A', 'B'].map(id => ({ id, value: id, color: 'blue' })),
        };
      }
      protected override getPropertyDataType() {
        return groupType
          ? this.propertyMetaGet(groupType)?.config.jsonValue.type({
              data: this.getPropertyData(),
              dataSource: this,
            })
          : undefined;
      }
      protected override getCellValue(row: string, id: string) {
        if (groupType && groupType !== 'multi-select' && id === 'p1')
          return single.value[row];
        return options.grouped && id === 'p1'
          ? tags.value[row]
          : super.getCellValue(row, id);
      }
      override cellValueChange(...args: unknown[]) {
        const [row, id, value] = args;
        if (
          groupType &&
          groupType !== 'multi-select' &&
          id === 'p1' &&
          typeof row === 'string'
        )
          single.value = { ...single.value, [row]: value };
        if (
          options.grouped &&
          id === 'p1' &&
          typeof row === 'string' &&
          Array.isArray(value)
        )
          tags.value = { ...tags.value, [row]: value };
      }
      viewPreferences(id: string) {
        const key = viewer.value + '/' + id;
        return {
          read: () => {
            const result = { ...preferences.value[key] };
            if (hidePrivateFilter.value) delete result.filter;
            return result;
          },
          write: (
            next: PersonalCriteria,
            layers?: readonly (keyof PersonalCriteria)[]
          ) => {
            touched(layers);
            const stored = { ...next };
            const previous = preferences.value[key];
            if (layers && !layers.includes('filter') && previous?.filter)
              stored.filter = previous.filter;
            if (layers && !layers.includes('sort') && previous?.sort)
              stored.sort = previous.sort;
            preferences.value = { ...preferences.value, [key]: stored };
          },
          canShare,
          shareReason: () => 'Restricted',
        };
      }
      workspaceProperties() {
        return catalog.value;
      }
      initializeWorkspaceValues = initialize;
      override implicitRows = options.grouped
        ? ['a', 'b', 'c', 'd']
        : ['a', 'b'];
      restrictRows(ids: string[]) {
        this.implicitRows = ids;
        this.invalidate();
      }
      override rowAdd(..._args: unknown[]) {
        this.implicitRows = [...this.implicitRows, 'new'];
        this.invalidate();
        return 'new';
      }
      protected override getPropertyName() {
        return 'Statut';
      }
      override propertyMetaGet(type: string) {
        if (type === 'title') return hostedTitleColumnConfig;
        return (
          Object.values(propertyPresets) as unknown as PropertyMetaConfig[]
        ).find(m => m.type === type);
      }
    }
    const source = new Source(model);
    if (options.noPort)
      Object.defineProperty(source, 'viewPreferences', { value: undefined });
    if (options.noCatalog)
      Object.defineProperty(source, 'workspaceProperties', {
        value: undefined,
      });
    const view = source.viewManager.viewGet('first')!;
    return {
      tags,
      single,
      hidePrivateFilter,
      touched,
      source,
      view,
      catalog,
      cells,
      initialize,
      views$,
      write,
      viewer,
      allowed,
      canShare,
      preferences,
    };
  }

  it.each(['table', 'kanban', 'gallery', 'list'])(
    'keeps %s presentation per view and refuses schema or cell writes',
    mode => {
      const { source, view, catalog, views$, write } = setup(mode);
      catalog.value = [...catalog.value, ...catalog.value];
      expect(source.properties$.value).toEqual(['title', 'p1']);
      expect(view.propertiesRaw$.value.map(p => p.id)).toEqual([
        'title',
        'p1',
        field,
      ]);
      expect(view.propertyIds$.value).not.toContain(field);
      expect(write).not.toHaveBeenCalled();
      const p = view.propertyGetOrCreate(field);
      const guards = (
        [
          'propertyNameSet',
          'propertyTypeSet',
          'propertyDataSet',
          'propertyDelete',
          'propertyDuplicate',
          'cellValueChange',
        ] as const
      ).map(method => vi.spyOn(source, method));
      p.hideSet(false);
      p.move({ before: true, id: 'p1' });
      expect(source.viewManager.viewGet('first')!.propertyIds$.value).toEqual([
        'title',
        field,
        'p1',
      ]);
      expect(
        source.viewManager.viewGet('other')!.propertyIds$.value
      ).not.toContain(field);
      expect(JSON.stringify(views$.value)).not.toContain('Statut');
      p.nameSet('Copy');
      p.delete?.();
      p.duplicate?.();
      p.typeSet?.('text');
      p.dataUpdate(() => ({ options: [] }));
      p.valueSet('a', 77);
      expect(guards.every(spy => spy.mock.calls.length === 0)).toBe(true);
      p.hideSet(true);
      expect(view.propertyIds$.value).not.toContain(field);
    }
  );

  it.each(['table', 'kanban', 'gallery', 'list'])(
    'reads hidden typed %s fields and initializes once, including zero',
    mode => {
      const { source, view, cells, initialize } = setup(mode, [
        rule('p1', 'is', 'cell'),
        rule(field, 'equal', 0),
      ]);
      const local = vi.spyOn(source, 'cellValueChange');
      expect(view.rows$.value).toHaveLength(0);
      view.rowAdd('end');
      expect(initialize).toHaveBeenCalledExactlyOnceWith('new', { [field]: 0 });
      expect(local).toHaveBeenCalledExactlyOnceWith('new', 'p1', 'cell');
      expect(cells.value.a).toEqual({ [field]: 10 });
      expect(
        source.viewManager.viewGet('first')!.rows$.value.map(row => row.rowId)
      ).toEqual(['new']);
    }
  );

  it.each(['table', 'kanban', 'list'])(
    'sorts numbers in %s and drops inaccessible data reactively',
    mode => {
      const { view, catalog, cells } = setup(mode, [], true);
      const p = view.propertyGetOrCreate(field);
      const cell = p.cellGetOrCreate('a');
      const order = () => view.rows$.value.map(row => row.rowId);
      expect(order()).toEqual(['b', 'a']);
      expect(cell.value$.value).toBe(10);
      cells.value = { ...cells.value, a: { [field]: 1 } };
      expect(order()).toEqual(['a', 'b']);
      catalog.value = [];
      expect(p.name$.value).toBe('');
      expect(cell.value$.value).toBeUndefined();
      expect(view.propertiesRaw$.value.some(prop => prop.id === field)).toBe(
        false
      );
      expect(order()).toEqual(['a', 'b']);
    }
  );

  it('does not initialize missing, conflicting, unfinished or retired values', () => {
    const { catalog, view, initialize } = setup('table', [
      rule(field, 'equal', 2),
      rule(field, 'equal', 3),
      rule('workspace:92', 'isOneOf', ['deleted']),
      rule('workspace:93', 'containsOneOf'),
      rule('workspace:94', 'isChecked'),
    ]);
    catalog.value = [
      ...catalog.value,
      ...['select', 'multi-select'].map((type, i) => ({
        id: 'workspace:' + (92 + i),
        type,
        name: 'Private',
        data: { options: [] },
        read: () => undefined,
      })),
    ];
    view.rowAdd('end');
    expect(initialize).not.toHaveBeenCalled();
    catalog.value = [];
    expect(view.rows$.value.length).toBe(3);
  });

  const numeric = (value: number): FilterGroup => ({
    type: 'group',
    op: 'and',
    conditions: [
      {
        type: 'filter',
        left: { type: 'ref', name: field },
        function: 'equal',
        args: [{ type: 'literal', value }],
      },
    ],
  });
  const sort: Sort = {
    sortBy: [{ ref: { type: 'ref', name: field }, desc: false }],
    manuallySort: [],
  };

  const localSort: Sort = {
    sortBy: [{ ref: { type: 'ref', name: 'p1' }, desc: true }],
    manuallySort: [],
  };
  const text: FilterGroup = {
    type: 'group',
    op: 'and',
    conditions: [
      {
        type: 'filter',
        left: { type: 'ref', name: 'p1' },
        function: 'is',
        args: [{ type: 'literal', value: 'cell' }],
      },
    ],
  };
  const nested: FilterGroup = {
    type: 'group',
    op: 'and',
    conditions: [
      text,
      { type: 'group', op: 'or', conditions: [numeric(197123)] },
    ],
  };
  const multiple: Sort = {
    ...sort,
    sortBy: [...localSort.sortBy, ...sort.sortBy],
  };
  const clear: FilterGroup = { type: 'group', op: 'and', conditions: [] };

  it('only touches the sort while a host temporarily hides a private filter', () => {
    const { view, preferences, hidePrivateFilter, touched, catalog } = setup();
    const settings = view.criteria!;
    settings.update({ filter: numeric(10) });
    const old = catalog.value;
    catalog.value = [];
    hidePrivateFilter.value = true;
    settings.update({ sort: localSort });
    expect(touched).toHaveBeenLastCalledWith(['sort']);
    settings.save();
    expect(touched).toHaveBeenLastCalledWith(['sort']);
    expect(preferences.value['one/first']).toMatchObject({
      filter: { value: numeric(10) },
    });
    catalog.value = old;
    hidePrivateFilter.value = false;
    expect(settings.effective$.value.filter).toEqual(numeric(10));
    settings.reset();
    expect(touched).toHaveBeenLastCalledWith(undefined);
  });

  it.each(['table', 'kanban', 'list'])(
    'offers typed workspace criteria in %s without a private port',
    mode => {
      const { view, views$ } = setup(mode, [], false, { noPort: true });
      expect(view.vars$.value.some(v => v.id === field)).toBe(true);
      view.criteria!.update({ sort });
      expect(view.rows$.value.map(row => row.rowId)).toEqual(['b', 'a']);
      view.criteria!.update({ filter: numeric(2) });
      expect(view.rows$.value.map(row => row.rowId)).toEqual(['b']);
      expect(views$.value[0]).toMatchObject({ filter: numeric(2), sort });
    }
  );

  it('keeps projected edits personal across users, restoration and subsequent edits', () => {
    const { view, viewer, views$, catalog, preferences, write, source } =
      setup();
    views$.value = views$.value.map(v => ({
      ...v,
      filter: nested,
      sort: multiple,
    }));
    const fields = catalog.value;
    catalog.value = [];
    const settings = view.criteria!;
    expect(settings.effective$.value.filter.conditions).toEqual([text]);
    expect(settings.effective$.value.sort).toEqual(localSort);
    settings.update({ filter: clear, sort: { ...sort, sortBy: [] } });
    expect(JSON.stringify(preferences.value)).not.toContain('197123');
    expect(JSON.stringify(preferences.value)).not.toContain(field);
    expect(preferences.value['one/first']).toMatchObject({
      filter: { partialBase: true },
      sort: { partialBase: true },
    });
    expect(settings.effective$.value.filter).toEqual(clear);
    settings.save();
    catalog.value = fields;
    viewer.value = 'two';
    expect(settings.effective$.value).toEqual({
      filter: nested,
      sort: multiple,
    });
    viewer.value = 'one';
    const reopened = source.viewManager.viewGet('first')!.criteria!;
    reopened.update({ filter: text, sort: localSort });
    expect(reopened.state$.value.allowed).toBe(false);
    reopened.save();
    expect(write).not.toHaveBeenCalled();
    reopened.reset();
    reopened.update({ filter: text, sort: localSort });
    reopened.save();
    expect(write).toHaveBeenCalledTimes(1);
  });

  it.each(['filter', 'sort'])(
    'blocks only an edited partial %s and not a separate complete layer',
    layer => {
      const { view, views$, catalog, write } = setup();
      views$.value = views$.value.map(v => ({
        ...v,
        ...(layer === 'filter' ? { filter: nested } : { sort: multiple }),
      }));
      const settings = view.criteria!;
      settings.update(
        layer === 'filter' ? { filter: clear } : { sort: localSort }
      );
      catalog.value = [];
      settings.save();
      expect(write).not.toHaveBeenCalled();
      settings.reset();
      settings.update(
        layer === 'filter' ? { sort: localSort } : { filter: text }
      );
      settings.save();
      expect(write).toHaveBeenCalledTimes(1);
      expect(views$.value[0]).toMatchObject(
        layer === 'filter'
          ? { filter: nested, sort: localSort }
          : { filter: text, sort: multiple }
      );
    }
  );

  it.each([true, false])(
    'keeps received columns without a catalogue (no preference port %s)',
    noPort => {
      const { view, views$ } = setup('table', [], false, {
        noCatalog: true,
        noPort,
      });
      if (!(view instanceof TableSingleView)) throw Error('table');
      const visible = { id: field, width: 287, hide: false };
      const hidden = { id: 'workspace:92', width: 182, hide: true };
      views$.value = views$.value.map(v => ({
        ...v,
        columns: [{ id: 'title' }, visible, { id: 'p1' }, hidden],
      }));
      expect(view.propertyIds$.value).toEqual(['title', 'p1']);
      view.propertyGetOrCreate('p1').updateWidth(301);
      expect(views$.value[0]).toMatchObject({
        columns: [{ id: 'title' }, visible, { id: 'p1', width: 301 }, hidden],
      });
    }
  );

  it.each([true, false])(
    'allows removal of a local column with the reserved prefix (no preference port %s)',
    noPort => {
      const { view, views$ } = setup('table', [], false, {
        noCatalog: true,
        noPort,
        collision: true,
      });
      if (!(view instanceof TableSingleView)) throw Error('table');
      views$.value = views$.value.map(v => ({
        ...v,
        columns: [{ id: 'title' }, { id: field }, { id: 'p1' }],
      }));
      view.dataUpdate(data => ({
        columns: data.columns.filter(c => c.id !== field),
      }));
      expect(views$.value[0]).toMatchObject({
        columns: [{ id: 'title' }, { id: 'p1' }],
      });
    }
  );

  it('keeps the original order and width without a preference port and protects incomplete shared layers', () => {
    const { view, catalog, views$, source } = setup('table', [], false, {
      noPort: true,
    });
    expect(view).toBeInstanceOf(TableSingleView);
    if (!(view instanceof TableSingleView)) return;
    const p = view.propertyGetOrCreate(field);
    p.hideSet(false);
    p.move({ before: true, id: 'p1' });
    p.updateWidth(287);
    const fields = catalog.value;
    catalog.value = [];
    view.propertyGetOrCreate('p1').updateWidth(301);
    catalog.value = fields;
    expect(view.propertyIds$.value).toEqual(['title', field, 'p1']);
    expect(p.width$.value).toBe(287);
    expect(view.propertyGetOrCreate('p1').width$.value).toBe(301);
    expect(view.vars$.value.map(v => v.id)).toContain(field);
    view.filterTrait.filterSet(nested);
    view.dataUpdate(() => ({ sort: multiple }));
    catalog.value = [];
    view.filterTrait.filterSet(clear);
    view.dataUpdate(() => ({ sort: undefined }));
    expect(views$.value[0]).toMatchObject({ filter: nested, sort: multiple });
    expect(source.viewManager.viewGet('first')!.rows$.value).toHaveLength(2);
  });

  it('treats explicit undefined criteria as personal clears even in a mixed command', () => {
    const { view, views$, preferences } = setup();
    if (!(view instanceof TableSingleView)) throw Error('table');
    views$.value = views$.value.map(v => ({
      ...v,
      filter: text,
      sort: multiple,
    }));
    view.dataUpdate(() => ({
      name: 'Renamed',
      filter: undefined,
      sort: undefined,
    }));
    expect(views$.value[0]).toMatchObject({
      name: 'Renamed',
      filter: text,
      sort: multiple,
    });
    expect(preferences.value['one/first']).toMatchObject({
      filter: { value: clear },
      sort: { value: { sortBy: [], manuallySort: [] } },
    });
  });

  it('gives a real local property priority over the reserved prefix and keeps removed virtual fields locked', () => {
    const { view, source, catalog } = setup('table', [], false, {
      collision: true,
    });
    const p = view.propertyGetOrCreate(field);
    expect(p.workspace).toBe(false);
    expect(source.workspacePropertyMap$.value.has(field)).toBe(false);
    expect(source.propertyReadonlyGet(field)).toBe(false);
    expect(source.cellValueGet('a', field)).toBe('cell');
    const remove = vi.spyOn(source, 'propertyDelete'),
      duplicate = vi.spyOn(source, 'propertyDuplicate');
    catalog.value = [];
    p.duplicate?.();
    p.delete?.();
    expect(duplicate).toHaveBeenCalledWith(field);
    expect(remove).toHaveBeenCalledWith(field);
    const second = setup();
    const old = second.view.propertyGetOrCreate(field);
    second.catalog.value = [];
    expect(old.workspace).toBe(true);
    expect(second.source.propertyReadonlyGet(field)).toBe(true);
    const blocked = vi.spyOn(second.source, 'propertyDelete');
    old.delete?.();
    expect(blocked).not.toHaveBeenCalled();
  });

  const and = (...conditions: unknown[]) => ({
    type: 'group',
    op: 'and',
    conditions,
  });
  const or = (...conditions: unknown[]) => ({
    type: 'group',
    op: 'or',
    conditions,
  });
  it.each(['table', 'kanban', 'list'])(
    'derives nested local and workspace defaults and shows the new %s row',
    mode => {
      const { view, source, initialize, cells } = setup(mode, [
        and(text, and(numeric(2), numeric(2))),
      ]);
      const local = vi.spyOn(source, 'cellValueChange');
      view.rowAdd('end');
      expect(local).toHaveBeenCalledExactlyOnceWith('new', 'p1', 'cell');
      expect(initialize).toHaveBeenCalledExactlyOnceWith('new', { [field]: 2 });
      expect(local.mock.invocationCallOrder[0]).toBeLessThan(
        initialize.mock.invocationCallOrder[0]!
      );
      expect(cells.value.new).toEqual({ [field]: 2 });
      expect(view.rows$.value.map(r => r.rowId)).toContain('new');
    }
  );

  it('intersects OR branches, preserving false and zero and skipping unrelated defaults', () => {
    const check = rule('workspace:box', 'isUnchecked');
    const { view, source, catalog, cells, initialize } = setup('table', [
      or(and(check, numeric(0), text), and(numeric(0), check)),
    ]);
    catalog.value = [
      ...catalog.value,
      {
        id: 'workspace:box',
        type: 'checkbox',
        name: 'Flag',
        data: {},
        read: row => cells.value[row]?.['workspace:box'],
      },
    ];
    const local = vi.spyOn(source, 'cellValueChange');
    view.rowAdd('end');
    expect(initialize).toHaveBeenCalledExactlyOnceWith('new', {
      [field]: 0,
      'workspace:box': false,
    });
    expect(local).not.toHaveBeenCalled();
    expect(view.rows$.value.map(r => r.rowId)).toContain('new');
  });

  it('never invents an OR default or revives an AND conflict', () => {
    for (const conditions of [
      [or(numeric(2), numeric(3))],
      [or(numeric(2), text)],
      [rule(field, 'equal', 2), and(numeric(9)), numeric(2)],
    ]) {
      const { view, initialize, source } = setup('table', conditions);
      const local = vi.spyOn(source, 'cellValueChange');
      view.rowAdd('end');
      expect(initialize).not.toHaveBeenCalled();
      expect(local).not.toHaveBeenCalled();
    }
    const { view, initialize, source } = setup();
    view.criteria!.update({
      filter: {
        type: 'group',
        op: 'or',
        conditions: [...numeric(2).conditions, ...text.conditions],
      },
    });
    const local = vi.spyOn(source, 'cellValueChange');
    view.rowAdd('end');
    expect(initialize).not.toHaveBeenCalled();
    expect(local).not.toHaveBeenCalled();
  });

  it('retains the imposed amount across bounds and nested alternatives in either order', () => {
    const positive = rule(field, 'greatThan', 0);
    for (const conditions of [
      [numeric(5), and(positive)],
      [and(positive), numeric(5)],
      [or(and(numeric(5), positive), numeric(5))],
      [numeric(5), or(rule(field, 'lessThan', 2), and(positive))],
    ]) {
      const { view, initialize } = setup('table', conditions);
      view.rowAdd('end');
      expect(initialize).toHaveBeenCalledExactlyOnceWith('new', { [field]: 5 });
      expect(view.rows$.value.map(row => row.rowId)).toContain('new');
    }
  });

  it('keeps alternatives until an enclosing exclusion leaves one amount, including zero', () => {
    for (const n of [5, 0]) {
      const choice = or(numeric(2), numeric(n));
      const exclude = rule(field, 'notEqual', 2);
      for (const conditions of [
        [choice, exclude],
        [exclude, and(choice)],
      ]) {
        const { view, initialize, write } = setup('table', conditions);
        view.rowAdd('end');
        expect(initialize).toHaveBeenCalledExactlyOnceWith('new', {
          [field]: n,
        });
        expect(view.rowIds$.value).toContain('new');
        expect(write).not.toHaveBeenCalled();
      }
    }
  });

  it('leaves unresolved or fully excluded choices empty without expanding independent alternatives', () => {
    const choice = or(numeric(2), numeric(5));
    for (const conditions of [
      [choice],
      [choice, rule(field, 'notEqual', 2), rule(field, 'notEqual', 5)],
      Array.from({ length: 32 }, () => choice),
    ]) {
      const { view, initialize } = setup('table', conditions);
      view.rowAdd('end');
      expect(initialize).not.toHaveBeenCalled();
    }
  });

  it('unites required multi-select tags once within a branch, including group A', () => {
    const required = (id: string) => rule('p1', 'containsAll', [id]);
    for (const key of [undefined, 'A']) {
      const { view, tags, source } = setup(
        'kanban',
        [required('A'), and(required('B'), required('A'))],
        false,
        { grouped: true }
      );
      const edit = vi.spyOn(source, 'cellValueChange');
      expect(view.rowAdd('end', key)).toBe('new');
      expect(edit).toHaveBeenCalledExactlyOnceWith('new', 'p1', ['A', 'B']);
      expect(tags.value.a).toEqual(['A']);
      expect(view.rowIds$.value).toContain('new');
    }
  });

  it('never unites alternative tags or creates a group card with a forbidden required tag', () => {
    const a = rule('p1', 'containsAll', ['A']),
      b = rule('p1', 'containsAll', ['B']);
    const ambiguous = setup('kanban', [or(a, b)], false, { grouped: true });
    ambiguous.view.rowAdd('end');
    expect(ambiguous.tags.value.new).toBeUndefined();
    const { view, source } = setup(
      'kanban',
      [a, b, rule('p1', 'doesNotContainOneOf', ['B'])],
      false,
      { grouped: true }
    );
    const create = vi.spyOn(source, 'rowAdd');
    expect(view.rowAdd('end', 'A')).toBe('');
    expect(create).not.toHaveBeenCalled();
  });

  it('uses the selected status to resolve a hidden workspace amount on the matching branch only', () => {
    const status = (id: string) => rule('p1', 'isOneOf', [id]);
    for (const key of ['A', 'B', undefined]) {
      const { view, source, single, initialize, write, cells } = setup(
        'kanban',
        [or(and(status('A'), numeric(2)), and(status('B'), numeric(5)))],
        false,
        { grouped: 'select' }
      );
      const edit = vi.spyOn(source, 'cellValueChange');
      const other = cells.value.a;
      expect(view.rowAdd('end', key)).toBe('new');
      if (key) {
        expect(initialize).toHaveBeenCalledExactlyOnceWith('new', {
          [field]: key === 'B' ? 5 : 2,
        });
        expect(single.value.new).toBe(key);
        expect(edit).toHaveBeenCalledExactlyOnceWith('new', 'p1', key);
        expect(view.rowIds$.value).toContain('new');
      } else {
        expect(edit).not.toHaveBeenCalled();
        expect(initialize).not.toHaveBeenCalled();
      }
      expect(cells.value.a).toBe(other);
      expect(write).not.toHaveBeenCalled();
    }
  });

  it('rejects group B before creation when amount 5 excludes the only other branch', () => {
    const { view, source, initialize, write } = setup(
      'kanban',
      [
        rule(field, 'equal', 5),
        rule(field, 'greatThan', 0),
        or(rule('p1', 'isOneOf', ['A']), rule(field, 'equal', 3)),
      ],
      false,
      { grouped: 'select' }
    );
    if (!(view instanceof KanbanSingleView)) throw Error('kanban');
    const create = vi.spyOn(source, 'rowAdd');
    const edit = vi.spyOn(source, 'cellValueChange');
    expect(view.groupTrait.groupDataMap$.value?.B).toBeDefined();
    expect(view.addCard('end', 'B')).toBe('');
    expect(create).not.toHaveBeenCalled();
    expect(edit).not.toHaveBeenCalled();
    expect(initialize).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it.each([
    ['A', rule(field, 'equal', 3)],
    ['B', rule(field, 'equal', 5)],
    ['B', rule('title', 'isNotEmpty')],
  ] as const)(
    'allows group %s when a branch is compatible or still undecided (%j)',
    (key, other) => {
      const { view, source, initialize } = setup(
        'kanban',
        [
          rule(field, 'equal', 5),
          rule(field, 'greatThan', 0),
          or(rule('p1', 'isOneOf', ['A']), other),
        ],
        false,
        { grouped: 'select' }
      );
      if (!(view instanceof KanbanSingleView)) throw Error('kanban');
      const create = vi.spyOn(source, 'rowAdd');
      const edit = vi.spyOn(source, 'cellValueChange');
      expect(view.addCard('end', key)).toBe('new');
      expect(create).toHaveBeenCalledExactlyOnceWith('end', {
        columnId: 'p1',
        key,
      });
      expect(edit).toHaveBeenCalledExactlyOnceWith('new', 'p1', key);
      expect(initialize).toHaveBeenCalledExactlyOnceWith('new', { [field]: 5 });
      expect(view.rowIds$.value).toContain('new');
    }
  );

  it('does not pick an arbitrary amount when two branches match the chosen group', () => {
    const status = rule('p1', 'isOneOf', ['B']);
    const { view, initialize, single } = setup(
      'kanban',
      [or(and(status, numeric(2)), and(status, numeric(5)))],
      false,
      { grouped: 'select' }
    );
    expect(view.rowAdd('end', 'B')).toBe('new');
    expect(single.value.new).toBe('B');
    expect(initialize).not.toHaveBeenCalled();
  });

  it('uses a native candidate inside the numeric group and its open bounds', () => {
    const gt = rule('p1', 'greatThan', 15),
      lt = rule('p1', 'lessThan', 19);
    for (const conditions of [
      [gt, lt],
      [lt, gt],
      [gt, or(rule('p1', 'equal', 17), rule('p1', 'equal', 7))],
    ]) {
      const { view, single, source } = setup('kanban', conditions, false, {
        grouped: 'number',
      });
      const edit = vi.spyOn(source, 'cellValueChange');
      expect(view.rowAdd('end', 'g:1')).toBe('new');
      expect(single.value.new).toBeGreaterThan(15);
      expect(single.value.new).toBeLessThan(19);
      expect(edit).toHaveBeenCalledTimes(1);
      expect(view.rowIds$.value).toContain('new');
    }
  });

  it('rejects disjoint numeric constraints even for a stale group gesture', () => {
    const { view, source } = setup(
      'kanban',
      [rule('p1', 'greatThan', 19), rule('p1', 'lessThan', 15)],
      false,
      { grouped: 'number' }
    );
    const create = vi.spyOn(source, 'rowAdd');
    expect(view.rowAdd('end', 'g:1')).toBe('');
    expect(create).not.toHaveBeenCalled();
  });

  it('does not apply an amount that violates every nested branch', () => {
    for (const conditions of [
      [numeric(5), or(numeric(3), numeric(4))],
      [numeric(5), rule(field, 'notEqual', 5)],
      [rule(field, 'greatThan', 8), numeric(5)],
    ]) {
      const { view, initialize } = setup('table', conditions);
      view.rowAdd('end');
      expect(initialize).not.toHaveBeenCalled();
    }
  });

  it.each(['table', 'kanban', 'gallery', 'list'])(
    'signals the requested group once and keeps both tags on %s creation',
    mode => {
      const { view, source, tags } = setup(
        mode,
        [rule('p1', 'containsAll', ['A', 'B'])],
        false,
        { grouped: true }
      );
      const create = vi.spyOn(source, 'rowAdd');
      const write = vi.spyOn(source, 'cellValueChange');
      const position = { before: true, id: 'a' };
      const row =
        view instanceof KanbanSingleView
          ? view.addCard(position, 'A')
          : view.rowAdd(position, 'A');
      if (view instanceof TableSingleView)
        view.groupTrait.moveCardTo(row, undefined, 'A', position);
      expect(tags.value.new).toEqual(['A', 'B']);
      expect(write).toHaveBeenCalledTimes(1);
      expect(create).toHaveBeenCalledExactlyOnceWith(position, {
        columnId: 'p1',
        key: 'A',
      });
      expect(view.rows$.value.map(r => r.rowId)).toContain('new');
    }
  );

  it('positions an already initialized table row without dropping other tags', () => {
    const { view, tags, views$, source } = setup(
      'table',
      [rule('p1', 'containsAll', ['A', 'B'])],
      false,
      { grouped: true }
    );
    if (!(view instanceof TableSingleView)) throw Error('table');
    const write = vi.spyOn(source, 'cellValueChange');
    const row = view.rowAdd('end');
    view.groupTrait.moveCardTo(row, undefined, 'A', { before: true, id: 'a' });
    expect(tags.value.new).toEqual(['A', 'B']);
    expect(write).toHaveBeenCalledTimes(1);
    expect(views$.value[0]).toMatchObject({
      groupProperties: expect.arrayContaining([
        expect.objectContaining({
          key: 'A',
          manuallyCardSort: ['new', 'a', 'b', 'c', 'd'],
        }),
      ]),
    });
  });

  it('rejects a conflicting Kanban group before adding, keeps general creation and allows intentional moves', () => {
    const { view, source, single } = setup(
      'kanban',
      [rule('p1', 'isOneOf', ['A'])],
      false,
      { grouped: 'select' }
    );
    if (!(view instanceof KanbanSingleView)) throw Error('kanban');
    const create = vi.spyOn(source, 'rowAdd');
    expect(view.addCard('end', 'B')).toBe('');
    expect(view.addCard({ before: true, id: 'a' }, 'B')).toBe('');
    expect(view.addCard('end', 'Ungroups')).toBe('');
    expect(create).not.toHaveBeenCalled();
    expect(view.rowAdd('end')).toBe('new');
    expect(create).toHaveBeenCalledExactlyOnceWith('end');
    expect(single.value.new).toBe('A');
    expect(view.rows$.value.map(r => r.rowId)).toContain('new');
    view.groupTrait.moveCardTo('new', 'A', 'B', 'end');
    expect(single.value.new).toBe('B');
  });

  it('honours a compatible explicit choice in an empty group without first writing the other option', () => {
    const { view, source, single } = setup(
      'kanban',
      [rule('p1', 'isOneOf', ['A', 'B'])],
      false,
      { grouped: 'select' }
    );
    if (!(view instanceof KanbanSingleView)) throw Error('kanban');
    expect(view.groupTrait.groupDataMap$.value?.B?.rows).toEqual([]);
    const write = vi.spyOn(source, 'cellValueChange');
    expect(view.addCard('start', 'B')).toBe('new');
    expect(write).toHaveBeenCalledExactlyOnceWith('new', 'p1', 'B');
    expect(single.value.new).toBe('B');
    expect(view.rows$.value.map(r => r.rowId)).toContain('new');
  });

  it('accepts a real empty-value group', () => {
    const { view, source } = setup('kanban', [], false, { grouped: 'select' });
    if (!(view instanceof KanbanSingleView)) throw Error('kanban');
    const create = vi.spyOn(source, 'rowAdd');
    expect(view.addCard('end', 'Ungroups')).toBe('new');
    expect(create).toHaveBeenCalledExactlyOnceWith('end', {
      columnId: 'p1',
      key: 'Ungroups',
    });
  });

  it('refuses a move or creation in a revoked date destination before any write', () => {
    const { view, source, single, views$, write } = setup('kanban', [], false, {
      grouped: 'date',
    });
    if (!(view instanceof KanbanSingleView)) throw Error('kanban');
    const from = String(single.value.a),
      to = String(single.value.b);
    expect(view.groupTrait.groupDataMap$.value?.[to]).toBeDefined();
    source.restrictRows(['a']);
    expect(view.groupTrait.groupDataMap$.value?.[to]).toBeUndefined();
    const snapshot = single.value;
    const stored = views$.value;
    const edit = vi.spyOn(source, 'cellValueChange');
    const create = vi.spyOn(source, 'rowAdd');
    view.groupTrait.moveCardTo('a', from, to, 'end');
    expect(edit).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    expect(single.value).toBe(snapshot);
    expect(views$.value).toBe(stored);
    expect(view.addCard('start', to)).toBe('');
    expect(create).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'initializes direct and grouped kanban cards once with real multi-select grouping (no catalogue %s)',
    noCatalog => {
      for (const grouped of [false, true]) {
        const { view, source, tags, initialize } = setup(
          'kanban',
          [rule('p1', 'containsAll', ['A'])],
          false,
          { noCatalog, grouped: true }
        );
        if (!(view instanceof KanbanSingleView)) throw Error('kanban');
        const local = vi.spyOn(source, 'cellValueChange');
        if (grouped) view.addCard('end', 'A');
        else view.rowAdd('end');
        expect(tags.value.new).toEqual(['A']);
        expect(local).toHaveBeenCalledTimes(1);
        expect(initialize).not.toHaveBeenCalled();
        expect(
          view.groupTrait.groupDataMap$.value?.A?.rows.map(r => r.rowId)
        ).toContain('new');
      }
    }
  );

  it('moves a card against the shared order, without persisting private sorting or filtering', () => {
    const { view, viewer, views$, cells, source } = setup('kanban', [], false, {
      grouped: true,
    });
    if (!(view instanceof KanbanSingleView)) throw Error('kanban');
    const read = vi.spyOn(source, 'cellValueGet');
    views$.value = views$.value.map(v => ({
      ...v,
      groupProperties: [
        {
          key: 'A',
          hide: false,
          manuallyCardSort: ['b', 'unknown', 'a', 'c', 'd'],
        },
        { key: 'hidden', hide: true, manuallyCardSort: ['unknown'] },
      ],
    }));
    cells.value = {
      a: { [field]: 4 },
      b: { [field]: 0 },
      c: { [field]: 1 },
      d: { [field]: 3 },
    };
    view.criteria!.update({
      filter: {
        ...numeric(0),
        conditions: [
          {
            type: 'filter',
            left: { type: 'ref', name: field },
            function: 'greatThan',
            args: [{ type: 'literal', value: 0 }],
          },
        ],
      },
      sort,
    });
    const rows = () =>
      view.groupTrait.groupsDataList$.value
        ?.find(g => g.key === 'A')
        ?.rows.map(r => r.rowId);
    expect(rows()).toEqual(['c', 'd', 'a']);
    view.groupTrait.moveCardTo('unknown', 'A', 'A', 'start');
    view.groupTrait.moveCardTo('d', 'A', 'A', { before: true, id: 'a' });
    viewer.value = 'two';
    expect(rows()).toEqual(['b', 'd', 'a', 'c']);
    expect(views$.value[0]).toMatchObject({
      groupProperties: expect.arrayContaining([
        expect.objectContaining({
          key: 'A',
          manuallyCardSort: ['b', 'unknown', 'd', 'a', 'c'],
        }),
        { key: 'hidden', hide: true, manuallyCardSort: ['unknown'] },
      ]),
    });
    expect(read.mock.calls.some(([id]) => id === 'unknown')).toBe(false);
  });

  it('keeps preferences personal across reopening, users and views, and only saves the changed layer', () => {
    const { view, source, viewer, write, views$, preferences } = setup();
    const settings = view.criteria!;
    settings.update({ filter: numeric(10) });
    expect(write).not.toHaveBeenCalled();
    expect(settings.state$.value.allowed).toBe(true);
    expect(
      source.viewManager.viewGet('first')!.rows$.value.map(r => r.rowId)
    ).toEqual(['a']);
    viewer.value = 'two';
    expect(view.rows$.value).toHaveLength(2);
    settings.update({ filter: numeric(2) });
    viewer.value = 'one';
    source.viewManager.setCurrentView('other');
    expect(source.viewManager.viewGet('other')!.rows$.value).toHaveLength(2);
    source.viewManager.setCurrentView('first');
    views$.value = views$.value.map(v =>
      v.id === 'first' ? { ...v, sort } : v
    );
    settings.save();
    expect(write).toHaveBeenCalledTimes(1);
    expect(views$.value[0]).toMatchObject({ sort, filter: numeric(10) });
    expect(preferences.value['one/first']).toEqual({});
    expect(preferences.value['two/first']?.filter?.value).toEqual(numeric(2));
    expect(settings.state$.value.dirty).toBe(false);
    settings.update({ filter: { type: 'group', op: 'and', conditions: [] } });
    expect(settings.state$.value.allowed).toBe(true);
    settings.reset();
    expect(view.rows$.value.map(r => r.rowId)).toEqual(['a']);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('keeps preferences after an unsuccessful document update, with no private column payload', () => {
    const { view, source, views$, preferences } = setup();
    view.criteria!.update({ filter: numeric(2) });
    view.propertyGetOrCreate(field).hideSet(false);
    expect(views$.value[0]).toMatchObject({ filter: { conditions: [] } });
    vi.spyOn(source, 'viewDataUpdate').mockImplementationOnce(() => {});
    view.criteria!.save();
    expect(preferences.value['one/first']?.filter?.value).toEqual(numeric(2));
    expect(view.criteria!.state$.value.dirty).toBe(true);
    view.criteria!.save();
    expect(views$.value[0]).toMatchObject({ filter: numeric(2) });
    expect(preferences.value['one/first']).toEqual({});
  });

  it('rejects stale option payloads, and restores column order after another edit', () => {
    const { view, catalog, cells } = setup();
    const previous = catalog.value;
    const p = view.propertyGetOrCreate(field);
    p.hideSet(false);
    p.move({ before: true, id: 'p1' });
    catalog.value = [];
    view.propertyGetOrCreate('p1').hideSet(true);
    catalog.value = previous.map(item => ({
      ...item,
      type: 'select',
      data: { options: [] },
    }));
    expect(view.propertyIds$.value).toEqual(['title', field]);
    cells.value = { a: { [field]: 'retired' } };
    expect(p.valueGet('a')).toBeUndefined();
  });

  it('never shares a restored invisible operand inside a nested group', () => {
    const { view, write } = setup();
    view.criteria!.update({
      filter: {
        type: 'group',
        op: 'and',
        conditions: [
          {
            type: 'group',
            op: 'or',
            conditions: [
              {
                type: 'filter',
                left: { type: 'ref', name: 'p1' },
                function: 'isEmpty',
                args: [{ type: 'literal', value: 'private text' }],
              },
            ],
          },
        ],
      },
      sort,
    });
    view.criteria!.save();
    expect(write).not.toHaveBeenCalled();
    expect(view.criteria!.state$.value.dirty).toBe(true);
  });

  it('refuses a stale or forbidden mixed save and keeps both changes', () => {
    const { view, allowed, write, views$, preferences } = setup();
    const settings = view.criteria!;
    settings.update({ filter: numeric(10), sort });
    expect(settings.state$.value.allowed).toBe(true);
    allowed.value = false;
    settings.save();
    expect(settings.state$.value.reason).toBe('Restricted');
    expect(preferences.value['one/first']?.sort).toBeDefined();
    allowed.value = true;
    views$.value = views$.value.map(v => ({ ...v, filter: numeric(2) }));
    settings.save();
    expect(settings.state$.value.conflict).toBe(true);
    expect(settings.state$.value.reason).toBeUndefined();
    expect(write).not.toHaveBeenCalled();
    expect(view.rows$.value.map(r => r.rowId)).toEqual(['a']);
  });

  it('offers text sharing again after removing a private condition', () => {
    const { view, canShare, write } = setup();
    const settings = view.criteria!;
    const text: FilterGroup = {
      type: 'group',
      op: 'or',
      conditions: [
        {
          type: 'filter',
          left: { type: 'ref', name: 'p1' },
          function: 'is',
          args: [{ type: 'literal', value: 'cell' }],
        },
      ],
    };
    canShare.mockImplementation(
      changes => changes.filter?.conditions.length === 1
    );
    settings.update({
      filter: { ...text, conditions: [...text.conditions, numeric(2)] },
      sort,
    });
    expect(settings.state$.value.reason).toBe('Restricted');
    settings.save();
    expect(write).not.toHaveBeenCalled();
    settings.update({ filter: text });
    expect(settings.state$.value.reason).toBeUndefined();
    settings.save();
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('uses the effective filter once per group card, with typed option ids and false', () => {
    const { view, catalog, initialize, write } = setup('kanban', [], false, {
      grouped: true,
    });
    const options = [{ id: 'x', value: 'private label', color: 'blue' }];
    catalog.value = ['select', 'multi-select', 'checkbox'].map((type, i) => ({
      type,
      id: 'workspace:' + i,
      name: 'Private',
      data: { options },
      read: () => undefined,
    }));
    expect(view).toBeInstanceOf(KanbanSingleView);
    if (!(view instanceof KanbanSingleView)) return;
    const group = vi.spyOn(view.groupTrait, 'addToGroup');
    view.filterTrait.filterSet({
      type: 'group',
      op: 'and',
      conditions: ['isOneOf', 'containsAll', 'isUnchecked'].map((fn, i) => ({
        type: 'filter',
        left: { type: 'ref', name: 'workspace:' + i },
        function: fn,
        args: i === 2 ? [] : [{ type: 'literal', value: ['x'] }],
      })),
    });
    view.addCard('end', 'A');
    expect(group).toHaveBeenCalledExactlyOnceWith('new', 'A');
    expect(initialize).toHaveBeenCalledExactlyOnceWith('new', {
      'workspace:0': 'x',
      'workspace:1': ['x'],
      'workspace:2': false,
    });
    expect(write).not.toHaveBeenCalled();
  });
});
