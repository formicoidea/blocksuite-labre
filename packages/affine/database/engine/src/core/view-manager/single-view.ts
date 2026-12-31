import type { InsertToPosition } from '@labre/affine-shared/utils';
import type { GeneralServiceIdentifier } from '@labre/global/di';
import { computed, type ReadonlySignal, signal } from '@preact/signals-core';

import { CriteriaController } from './view-criteria.js';
import type { DataSource, ViewCriteria } from '../data-source/base.js';
import type { Variable } from '../expression/types.js';
import { filterTraitKey } from '../filter/trait.js';
import { generateDefaultValues } from '../filter/generate-default-values.js';
import { groupTraitKey } from '../group-by/trait.js';
import type { DVJSON } from '../property/types.js';
import { fromJson } from '../property/utils.js';
import type { PropertyMetaConfig } from '../property/property-config.js';
import type { TraitKey } from '../traits/key.js';
import type { DatabaseFlags } from '../types.js';
import { columnNumberText } from '../../property-presets/number/utils/column-number.js';
import { computedLock } from '../utils/lock.js';
import type { DataViewDataType, ViewMeta } from '../view/data-view.js';
import { type Cell, CellBase } from './cell.js';
import type { Property } from './property.js';
import { type Row, RowBase } from './row.js';
import type { ViewManager } from './view-manager.js';

/**
 * True when a stored `mode` has no preset of its own and the source draws it
 * through another one (ADR 0035 §6: a `timeline`, a mode from a newer
 * client, an import). The one spelling of the rule, read by
 * `SingleView.shownAsFallback$` and by the views bar's tabs, which must not
 * build a view per tab to ask.
 */
export function modeShownAsFallback(
  dataSource: Pick<DataSource, 'viewMetaGet'>,
  mode: string
): boolean {
  return dataSource.viewMetaGet(mode).type !== mode;
}

export type MainProperties = {
  titleColumn?: string;
  iconColumn?: string;
  imageColumn?: string;
};

export interface SingleView {
  readonly id: string;
  readonly type: string;
  readonly manager: ViewManager;
  readonly meta: ViewMeta;
  readonly readonly$: ReadonlySignal<boolean>;
  /**
   * The stored mode has no preset here and `meta` is the source's fallback:
   * the view is drawn, its settings are read-only, its data is never written.
   */
  readonly shownAsFallback$: ReadonlySignal<boolean>;
  /**
   * The source's properties are locked by its host (ADR 0035 amendment of
   * 2026-10-29): `propertyAdd` adds nothing, and every property says it
   * cannot be renamed, retyped, duplicated or deleted. Per-view settings
   * (hide, order, width, filters, sorts, groups, colours) are unaffected.
   */
  readonly propertiesLocked$: ReadonlySignal<boolean>;
  /**
   * The source takes no new row (same amendment): `rowAdd` adds nothing
   * and answers `''`. Existing rows stay editable and deletable.
   */
  readonly rowsLocked$: ReadonlySignal<boolean>;
  /**
   * The source keeps its rows (issue #763, ADR 0035 amendment of
   * 2026-12-09): `rowsDelete` and `Row.delete` delete nothing, and no menu
   * entry, key or cut deletes a row. Adding rows and editing cells are
   * governed by `readonly$` and `rowsLocked$` alone.
   */
  readonly rowsDeleteLocked$: ReadonlySignal<boolean>;

  delete(): void;

  duplicate(): void;

  readonly name$: ReadonlySignal<string>;

  nameSet(name: string): void;

  readonly propertiesRaw$: ReadonlySignal<Property[]>;
  readonly propertyMap$: ReadonlySignal<Record<string, Property>>;
  readonly properties$: ReadonlySignal<Property[]>;
  readonly propertyIds$: ReadonlySignal<string[]>;
  readonly detailProperties$: ReadonlySignal<Property[]>;
  readonly rowsRaw$: ReadonlySignal<Row[]>;
  readonly rows$: ReadonlySignal<Row[]>;
  readonly rowIds$: ReadonlySignal<string[]>;

  readonly criteria?: CriteriaController;
  readonly vars$: ReadonlySignal<Variable[]>;

  readonly featureFlags$: ReadonlySignal<DatabaseFlags>;

  propertyGetOrCreate(propertyId: string): Property;
  rowGetOrCreate(rowId: string): Row;
  cellGetOrCreate(rowId: string, propertyId: string): Cell;

  rowAdd(insertPosition: InsertToPosition, groupKey?: string): string;
  rowsDelete(rows: string[]): void;

  readonly propertyMetas$: ReadonlySignal<PropertyMetaConfig[]>;

  propertyAdd(
    toAfterOfProperty: InsertToPosition,
    ops?: {
      type?: string;
      name?: string;
    }
  ): string | undefined;

  serviceGet<T>(key: GeneralServiceIdentifier<T>): T | null;
  serviceGetOrCreate<T>(key: GeneralServiceIdentifier<T>, create: () => T): T;

  traitGet<T>(key: TraitKey<T>): T | undefined;

  mainProperties$: ReadonlySignal<MainProperties>;

  lockRows(lock: boolean): void;

  /** While searching, even an unfiltered count depends on the visible cells. */
  readonly searchPropertyIds$?: ReadonlySignal<readonly string[]>;

  isLocked$: ReadonlySignal<boolean>;
}

export abstract class SingleViewBase<
  ViewData extends DataViewDataType = DataViewDataType,
> implements SingleView {
  private readonly searchString = signal('');

  readonly searchPropertyIds$ = computed(() =>
    this.searchString.value ? this.propertyIds$.value : []
  );

  private readonly controller = new CriteriaController(this);
  get criteria() {
    return (this.dataSource.viewPreferences ||
      this.dataSource.workspaceProperties) &&
      !this.shownAsFallback$.value
      ? this.controller
      : undefined;
  }

  private readonly traitMap = new Map<symbol, unknown>();

  /** The view data exactly as stored, whatever its mode. */
  private readonly storedData$ = computed(() => {
    return this.dataSource.viewDataGet(this.id);
  });

  /**
   * {@link modeShownAsFallback} for this view. Read from the stored mode,
   * never from `type`, which a preset may derive from {@link data$}.
   */
  readonly shownAsFallback$: ReadonlySignal<boolean> = computed(() => {
    const mode = this.storedData$.value?.mode;
    return mode != null && modeShownAsFallback(this.dataSource, mode);
  });

  /**
   * A fallback view reads the preset's DEFAULT data, keeping only its id,
   * name and stored mode: the stored keys belong to a preset this client does
   * not have, so neither a filter nor a column list is trusted from them, and
   * the preset draws the source's properties as a fresh view would.
   */
  data$ = computed(() => {
    const stored = this.storedData$.value;
    if (!stored || !this.shownAsFallback$.value) {
      return stored as ViewData | undefined;
    }
    const meta = this.dataSource.viewMetaGet(stored.mode);
    return {
      ...meta.model.defaultData(this.manager),
      id: stored.id,
      name: stored.name,
      mode: stored.mode,
    } as ViewData;
  });

  abstract detailProperties$: ReadonlySignal<Property[]>;

  protected lockRows$ = signal(false);

  isLocked$ = computed(() => {
    return this.lockRows$.value;
  });

  abstract mainProperties$: ReadonlySignal<MainProperties>;

  name$: ReadonlySignal<string> = computed(() => {
    return this.data$.value?.name ?? '';
  });

  propertyIds$: ReadonlySignal<string[]> = computed(() => {
    return this.properties$.value.map(v => v.id);
  });

  propertyMap$: ReadonlySignal<Record<string, Property>> = computed(() => {
    return Object.fromEntries(this.properties$.value.map(v => [v.id, v]));
  });

  abstract properties$: ReadonlySignal<Property[]>;

  abstract propertiesRaw$: ReadonlySignal<Property[]>;

  /** The source schema stays local. A view overlays the authorized catalogue. */
  protected orderedPropertyIds(columns: readonly { id: string }[] | undefined) {
    const ids = new Set(this.dataSource.properties$.value);
    const fields =
      this.dataSource.workspaceProperties &&
      this.dataSource.workspacePropertyMap$?.value;
    if (
      fields &&
      !this.shownAsFallback$.value &&
      ['table', 'kanban', 'gallery', 'list', 'feed'].includes(this.type)
    ) {
      for (const id of fields.keys()) ids.add(id);
    }
    const ordered: string[] = [];
    for (const { id } of columns ?? []) {
      if (ids.delete(id)) ordered.push(id);
    }
    return [...ordered, ...ids];
  }

  abstract readonly$: ReadonlySignal<boolean>;

  readonly propertiesLocked$: ReadonlySignal<boolean> = computed(
    () => this.dataSource.propertiesLocked$?.value ?? false
  );

  readonly rowsLocked$: ReadonlySignal<boolean> = computed(
    () => this.dataSource.rowsLocked$?.value ?? false
  );

  rowsRaw$ = computed(() => {
    return this.dataSource.rows$.value.map(id => this.rowGetOrCreate(id));
  });

  rows$ = computedLock(
    computed(() => {
      return this.rowsMapping(this.rowsRaw$.value);
    }),
    this.isLocked$
  );

  readonly rowsDeleteLocked$: ReadonlySignal<boolean> = computed(
    () => this.dataSource.rowsDeleteLocked$?.value ?? false
  );

  rowsDelete(rows: string[]): void {
    // Refused, not only hidden: a control the chrome missed deletes nothing.
    if (this.rowsDeleteLocked$.peek()) return;
    this.lockRows(false);
    this.dataSource.rowDelete(rows);
  }

  rowIds$ = computed(() => {
    return this.rowsRaw$.value.map(v => v.rowId);
  });

  vars$ = computed(() => {
    return this.propertiesRaw$.value.flatMap(property => {
      if (property.workspace && !this.criteria) return [];
      const propertyMeta = this.dataSource.propertyMetaGet(
        property.type$.value
      );
      if (!propertyMeta) {
        return [];
      }
      return {
        id: property.id,
        name: property.name$.value,
        workspace: property.workspace,
        type: propertyMeta.config.jsonValue.type({
          data: property.data$.value,
          dataSource: this.dataSource,
        }),
        icon: property.icon,
        propertyType: property.type$.value,
        numberText: () => {
          const everyRow$ = this.rowsRaw$;
          return columnNumberText(
            this.dataSource,
            propertyMeta.config.numberFormat?.({
              data: property.data$.value,
              // Every row, not the filtered ones: a condition that matches
              // none keeps its unit. Read only by the types that need them.
              get rawValues() {
                return everyRow$.value.map(
                  row => property.cellGetOrCreate(row.rowId).value$.value
                );
              },
            })
          );
        },
      };
    });
  });

  protected get dataSource() {
    return this.manager.dataSource;
  }

  get featureFlags$() {
    return this.dataSource.featureFlags$;
  }

  get isLocked() {
    return this.lockRows$.value;
  }

  get meta() {
    return this.dataSource.viewMetaGet(this.type);
  }

  get propertyMetas$() {
    return this.dataSource.propertyMetas$;
  }

  abstract get type(): string;

  constructor(
    public manager: ViewManager,
    public id: string
  ) {}

  private searchRowsMapping(rows: Row[], searchString: string): Row[] {
    return rows.filter(row => {
      if (searchString) {
        const containsSearchString = this.propertyIds$.value.some(
          propertyId => {
            return this.cellGetOrCreate(row.rowId, propertyId)
              .stringValue$.value?.toLowerCase()
              .includes(searchString?.toLowerCase());
          }
        );
        if (!containsSearchString) {
          return false;
        }
      }
      return this.isShow(row.rowId);
    });
  }

  cellGetOrCreate(rowId: string, propertyId: string): Cell {
    return new CellBase(this, propertyId, rowId);
  }

  serviceGet<T>(key: GeneralServiceIdentifier<T>): T | null {
    return this.dataSource.serviceGet(key);
  }

  serviceGetOrCreate<T>(key: GeneralServiceIdentifier<T>, create: () => T): T {
    return this.dataSource.serviceGetOrCreate(key, create);
  }

  dataUpdate(updater: (viewData: ViewData) => Partial<ViewData>): void {
    // A fallback view's stored data is never rewritten (ADR 0035 §6): every
    // setting it shows is the fallback preset's default, and writing one back
    // would mix that preset's keys into another mode's data. Cells are the
    // source's, not the view's, and stay writable.
    if (this.shownAsFallback$.peek()) return;
    const criteria = this.criteria;
    if (!criteria) {
      // A menu left open when the right was withdrawn writes nothing.
      if (this.readonly$.peek()) return;
      this.dataSource.viewDataUpdate<ViewData>(this.id, data =>
        this.keepWorkspaceColumns(data, updater(data))
      );
      return;
    }
    const stored = this.storedData$.peek() as
      | (ViewData & ViewCriteria)
      | undefined;
    if (!stored) return;
    const patch = { ...updater(stored) } as Partial<ViewData> & ViewCriteria;
    // Also cover direct view commands. Never mix private criteria into a
    // column resize, a visibility gesture or another shared view setting.
    if ('filter' in patch || 'sort' in patch) {
      criteria.update(patch);
      delete patch.filter;
      delete patch.sort;
    }
    if (!Object.keys(patch).length || this.readonly$.peek()) return;
    this.dataSource.viewDataUpdate<ViewData>(this.id, data =>
      this.keepWorkspaceColumns(data, patch)
    );
  }

  private keepWorkspaceColumns(
    stored: ViewData,
    patch: Partial<ViewData>
  ): Partial<ViewData> {
    if (
      'columns' in patch &&
      Array.isArray(patch.columns) &&
      'columns' in stored &&
      Array.isArray(stored.columns)
    ) {
      // Older mounts may have neither port. Preserve unknown workspace
      // presentation, but never restore a local column the updater removed.
      const columns = patch.columns.slice();
      const seen = new Set(columns.map(column => column?.id));
      for (const [i, column] of stored.columns.entries()) {
        const id = column?.id;
        if (
          typeof id === 'string' &&
          id.startsWith('workspace:') &&
          !seen.has(id) &&
          !this.dataSource.properties$.peek().includes(id)
        ) {
          columns.splice(i, 0, column);
          seen.add(id);
        }
      }
      if (columns.length !== patch.columns.length) return { ...patch, columns };
    }
    return patch;
  }

  delete(): void {
    this.manager.viewDelete(this.id);
  }

  duplicate(): void {
    this.manager.viewDuplicate(this.id);
  }

  abstract isShow(rowId: string): boolean;

  lockRows(lock: boolean) {
    this.lockRows$.value = lock;
  }

  nameSet(name: string): void {
    this.dataUpdate(() => {
      return {
        name,
      } as ViewData;
    });
  }

  propertyAdd(
    position: InsertToPosition,
    ops?: {
      type?: string;
      name?: string;
    }
  ): string | undefined {
    // Refused here, not only hidden: every gesture that adds a property
    // (a header's "+", "Insert left", the properties list, the record
    // detail) passes through this method.
    if (this.propertiesLocked$.peek()) return;
    const id = this.dataSource.propertyAdd(position, ops);
    if (!id) {
      return;
    }
    const property = this.propertyGetOrCreate(id);
    property.move(position);
    return id;
  }

  abstract propertyGetOrCreate(propertyId: string): Property;

  rowAdd(insertPosition: InsertToPosition | number, groupKey?: string): string {
    // `''` rather than `undefined`: the signature is one hosts call, and a
    // return type never gains a case in a minor. Callers test the id.
    if (this.rowsLocked$.peek()) return '';
    this.lockRows(false);
    const filter = this.traitGet(filterTraitKey)?.filter$.peek();
    const groups = groupKey != null ? this.traitGet(groupTraitKey) : undefined;
    const target =
      groupKey != null ? groups?.creationTarget(groupKey, filter) : undefined;
    if (groupKey != null && !target) return '';
    const defaults = target?.defaults ?? this.filterDefaults(filter);
    const id = target
      ? this.dataSource.rowAdd(insertPosition, target.request)
      : this.dataSource.rowAdd(insertPosition);
    if (!id) return id;
    this.initializeFilterValues(id, defaults);
    if (target) groups?.addToGroup(id, target.request.key);
    return id;
  }

  private filterDefaults(
    filter = this.traitGet(filterTraitKey)?.filter$.peek()
  ): Record<string, DVJSON> {
    return filter?.conditions.length
      ? generateDefaultValues(filter, this.vars$.peek())
      : Object.create(null);
  }

  /** Convert once, before a local group supplies its own value. Only the
   * creating host can accept defaults for otherwise read-only virtual cells. */
  protected initializeFilterValues(
    rowId: string,
    defaults = this.filterDefaults()
  ): void {
    if (this.readonly$.peek()) return;
    const workspace: Record<string, unknown> = {};
    for (const [id, value] of Object.entries(defaults)) {
      const property = this.propertyGetOrCreate(id);
      const meta = property.meta$.value;
      if (!meta) continue;
      const raw = fromJson(meta.config, {
        value,
        data: property.data$.value,
        dataSource: this.dataSource,
      });
      if (property.workspace) {
        if (raw != null) workspace[id] = raw;
      } else {
        this.cellGetOrCreate(rowId, id).valueSet(raw);
      }
    }
    if (Object.keys(workspace).length) {
      this.dataSource.initializeWorkspaceValues?.(rowId, workspace);
    }
  }

  rowGetOrCreate(rowId: string): Row {
    return new RowBase(this, rowId);
  }

  protected rowsMapping(rows: Row[]): Row[] {
    return this.searchRowsMapping(rows, this.searchString.value);
  }

  setSearch(str: string): void {
    this.searchString.value = str;
  }

  traitGet<T>(key: TraitKey<T>): T | undefined {
    return this.traitMap.get(key.key) as T | undefined;
  }

  protected traitSet<T>(key: TraitKey<T>, value: T): T {
    this.traitMap.set(key.key, value);
    return value;
  }
}
