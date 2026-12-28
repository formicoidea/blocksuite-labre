import type { ColumnDataType } from '@labre/affine-model';
import type { InsertToPosition } from '@labre/affine-shared/utils';
import {
  Container,
  createScope,
  type GeneralServiceIdentifier,
  type ServiceProvider,
} from '@labre/global/di';
import { computed, type ReadonlySignal, signal } from '@preact/signals-core';

import type { FilterGroup } from '../filter/types.js';
import type { Sort } from '../sort/types.js';
import type { FormulaHistory } from '../formula/types.js';
import type { TypeInstance } from '../logical/type.js';
import type { PropertyMetaConfig } from '../property/property-config.js';
import type { DatabaseFlags } from '../types.js';
import type { ViewConvertConfig } from '../view/convert.js';
import type { DataViewDataType, ViewMeta } from '../view/data-view.js';
import type { ViewManager } from '../view-manager/view-manager.js';
import {
  type CellStatus,
  type DataSourceHydration,
  VALUES_READY,
  type ValuesState,
} from './hydration.js';

export type RowIcon =
  | { type: 'emoji'; unicode: string }
  | { type: 'affine-icon'; name: string; color: string };

/** A viewer-authorized virtual field. Its id starts with workspace: (ADR 0069). */
export interface WorkspaceProperty {
  readonly id: string;
  readonly type: string;
  readonly name: string;
  readonly data: Record<string, unknown>;
  read(rowId: string): unknown;
}

export type ViewCriteria = { filter?: FilterGroup; sort?: Sort };
type PersonalLayer<T> = {
  value: T;
  base: T;
  /** A projected baseline is private even if access is later restored. */
  partialBase?: true;
};
export type PersonalCriteria = {
  filter?: PersonalLayer<FilterGroup>;
  sort?: PersonalLayer<Sort>;
};

export interface ViewPreferences {
  read(): PersonalCriteria;
  /** With touched, preserve other layers even when read() hides them. */
  write(
    next: PersonalCriteria,
    touched?: readonly (keyof PersonalCriteria)[]
  ): void;
  /** Reactive. Recheck view rights and operand disclosure at the gesture. */
  canShare(changes: ViewCriteria): boolean;
  /** Localized, safe to display, never used to authorize a write. */
  shareReason?(changes: ViewCriteria): string | undefined;
}

/** Local schema wins, even for an id that predates the reserved namespace. */
export function isWorkspaceId(source: DataSource, id: string) {
  return (
    !!source.workspaceProperties &&
    id.startsWith('workspace:') &&
    !source.properties$.value.includes(id)
  );
}

/** A transient creation gesture. Do not persist it or derive a cell from it. */
export type RowAddGroup = { readonly columnId: string; readonly key: string };

export interface DataSource extends DataSourceHydration {
  /** Without this port the original shared view gestures are unchanged. */
  viewPreferences?(viewId: string): ViewPreferences;
  /** Read signals here. The host checks membership again on each read. */
  workspaceProperties?(): readonly WorkspaceProperty[];
  /** A separate catalogue so schema consumers never copy or group these fields. */
  readonly workspacePropertyMap$?: ReadonlySignal<
    ReadonlyMap<string, WorkspaceProperty>
  >;
  /** Only on the row just created. The host rechecks creation and write access. */
  initializeWorkspaceValues?(
    rowId: string,
    values: Readonly<Record<string, unknown>>
  ): void;

  /** Pure discovery. Showing the formula catalogue must not load history. */
  isFormulaSeriesProperty?(propertyId: string): boolean;
  /** Restricted to this source, viewer and selected period. */
  formulaHistory?(
    propertyId: string,
    rowId: string
  ): FormulaHistory | undefined;
  /** Read signals here. Null draws a page, absence leaves titles unchanged. */
  rowIconOf?(rowId: string): RowIcon | null;
  /** The host owns the picker, permission checks and persistence. */
  changeRowIcon?(rowId: string, anchor: HTMLElement): void;
  canChangeRowIcon?(rowId: string): boolean;

  readonly$: ReadonlySignal<boolean>;
  /**
   * The current view's source refuses new, renamed, deleted, duplicated or
   * retyped properties (a host's policy, ADR 0035 amendment of 2026-10-29).
   * Absent, nothing is locked. Read through `SingleView.propertiesLocked$`.
   */
  propertiesLocked$?: ReadonlySignal<boolean>;
  /** The current view's source cannot be read, or not yet; absent, it can. */
  sourceMissing$?: ReadonlySignal<boolean>;
  /** The effective database, including a hosted view's implicit home. */
  readonly currentDatabaseId$?: ReadonlySignal<string | undefined>;
  /** The current view's source refuses new rows; absent, it takes them. */
  rowsLocked$?: ReadonlySignal<boolean>;
  /**
   * Whether the row is known to be deleted, read as a signal: its open editor
   * closes and writes nothing (ADR 0066). A row merely missing from `rows$`,
   * a source reloading, is not. Absent, the source does not say.
   */
  rowDeleted?(rowId: string): boolean;
  /**
   * The current view's source keeps its rows: they stay editable, none is
   * deleted from the view (issue #763, ADR 0035 amendment of 2026-12-09).
   * Absent, rows delete as before. Read through `SingleView.rowsDeleteLocked$`.
   */
  rowsDeleteLocked$?: ReadonlySignal<boolean>;
  properties$: ReadonlySignal<string[]>;
  featureFlags$: ReadonlySignal<DatabaseFlags>;

  cellValueGet(rowId: string, propertyId: string): unknown;
  cellValueGet$(
    rowId: string,
    propertyId: string
  ): ReadonlySignal<unknown | undefined>;
  cellValueChange(rowId: string, propertyId: string, value: unknown): void;

  rows$: ReadonlySignal<string[]>;
  rowAdd(position: InsertToPosition | number, group?: RowAddGroup): string;
  rowDelete(ids: string[]): void;
  rowMove(rowId: string, position: InsertToPosition): void;

  propertyMetas$: ReadonlySignal<PropertyMetaConfig[]>;
  allPropertyMetas$: ReadonlySignal<PropertyMetaConfig[]>;

  propertyNameGet$(propertyId: string): ReadonlySignal<string | undefined>;
  propertyNameGet(propertyId: string): string;
  propertyNameSet(propertyId: string, name: string): void;

  propertyTypeGet(propertyId: string): string | undefined;
  propertyTypeGet$(propertyId: string): ReadonlySignal<string | undefined>;
  propertyTypeSet(propertyId: string, type: string): void;
  propertyTypeCanSet(propertyId: string): boolean;

  propertyDataGet(propertyId: string): Record<string, unknown>;
  propertyDataGet$(
    propertyId: string
  ): ReadonlySignal<Record<string, unknown> | undefined>;
  propertyDataSet(propertyId: string, data: Record<string, unknown>): void;

  propertyDataTypeGet(propertyId: string): TypeInstance | undefined;
  propertyDataTypeGet$(
    propertyId: string
  ): ReadonlySignal<TypeInstance | undefined>;

  propertyReadonlyGet(propertyId: string): boolean;
  propertyReadonlyGet$(propertyId: string): ReadonlySignal<boolean>;

  propertyMetaGet(type: string): PropertyMetaConfig | undefined;
  propertyAdd(
    insertToPosition: InsertToPosition,
    ops?: {
      type?: string;
      name?: string;
    }
  ): string | undefined;

  propertyDuplicate(propertyId: string): string | undefined;
  propertyCanDuplicate(propertyId: string): boolean;

  propertyDelete(id: string): void;
  propertyCanDelete(propertyId: string): boolean;

  provider: ServiceProvider;
  serviceGet<T>(key: GeneralServiceIdentifier<T>): T | null;
  serviceGetOrCreate<T>(key: GeneralServiceIdentifier<T>, create: () => T): T;

  viewConverts: ViewConvertConfig[];
  viewManager: ViewManager;
  viewMetas: ViewMeta[];
  viewDataList$: ReadonlySignal<DataViewDataType[]>;

  viewDataGet(viewId: string): DataViewDataType | undefined;
  viewDataGet$(viewId: string): ReadonlySignal<DataViewDataType | undefined>;

  viewDataAdd(viewData: DataViewDataType): string;
  viewDataDuplicate(id: string): string;
  viewDataDelete(viewId: string): void;
  viewDataMoveTo(id: string, position: InsertToPosition): void;
  viewDataUpdate<ViewData extends DataViewDataType>(
    id: string,
    updater: (data: ViewData) => Partial<ViewData>
  ): void;

  viewMetaGet(type: string): ViewMeta;
  viewMetaGet$(type: string): ReadonlySignal<ViewMeta | undefined>;

  viewMetaGetById(viewId: string): ViewMeta | undefined;
  viewMetaGetById$(viewId: string): ReadonlySignal<ViewMeta | undefined>;
}

export const DataSourceScope = createScope('data-source');

export abstract class DataSourceBase implements DataSource {
  /** Every cell is `ready` unless a source says otherwise (ADR 0035 §9e). */
  cellStatus(_rowId: string, _propertyId: string): CellStatus {
    return 'ready';
  }

  valuesState$: ReadonlySignal<ValuesState> = signal(VALUES_READY);

  /** Nothing is locked unless a source says so (`HostedDataSourceBase`). */
  readonly propertiesLocked$: ReadonlySignal<boolean> = signal(false);

  readonly rowsLocked$: ReadonlySignal<boolean> = signal(false);

  readonly rowsDeleteLocked$: ReadonlySignal<boolean> = signal(false);

  protected isWorkspaceProperty(id: string): boolean {
    return isWorkspaceId(this, id);
  }

  propertyTypeCanSet(propertyId: string): boolean {
    return !this.isFixedProperty(propertyId);
  }
  propertyCanDuplicate(propertyId: string): boolean {
    return !this.isFixedProperty(propertyId);
  }
  propertyCanDelete(propertyId: string): boolean {
    return !this.isFixedProperty(propertyId);
  }
  protected container = new Container();

  abstract get parentProvider(): ServiceProvider;

  abstract featureFlags$: ReadonlySignal<DatabaseFlags>;

  abstract properties$: ReadonlySignal<string[]>;

  abstract propertyMetas$: ReadonlySignal<PropertyMetaConfig[]>;

  abstract allPropertyMetas$: ReadonlySignal<PropertyMetaConfig[]>;

  abstract readonly$: ReadonlySignal<boolean>;

  abstract rows$: ReadonlySignal<string[]>;

  abstract viewConverts: ViewConvertConfig[];

  abstract viewDataList$: ReadonlySignal<DataViewDataType[]>;

  abstract viewManager: ViewManager;

  abstract viewMetas: ViewMeta[];

  abstract cellValueChange(
    rowId: string,
    propertyId: string,
    value: unknown
  ): void;

  abstract cellValueChange(
    rowId: string,
    propertyId: string,
    value: unknown
  ): void;

  abstract cellValueGet(rowId: string, propertyId: string): unknown;

  cellValueGet$(
    rowId: string,
    propertyId: string
  ): ReadonlySignal<unknown | undefined> {
    return computed(() => this.cellValueGet(rowId, propertyId));
  }

  get provider() {
    return this.container.provider(DataSourceScope, this.parentProvider);
  }

  serviceGet<T>(key: GeneralServiceIdentifier<T>): T | null {
    return this.provider.getOptional(key) ?? null;
  }

  serviceSet<T>(key: GeneralServiceIdentifier<T>, value: T): void {
    this.container.addValue(key, value, { scope: DataSourceScope });
  }

  serviceGetOrCreate<T>(key: GeneralServiceIdentifier<T>, create: () => T): T {
    const result = this.serviceGet(key);
    if (result != null) {
      return result;
    }
    const value = create();
    this.serviceSet(key, value);
    return value;
  }

  abstract propertyAdd(
    insertToPosition: InsertToPosition,
    ops?: {
      type?: string;
      name?: string;
    }
  ): string | undefined;

  abstract propertyDataGet(propertyId: string): Record<string, unknown>;

  propertyDataGet$(
    propertyId: string
  ): ReadonlySignal<Record<string, unknown> | undefined> {
    return computed(() => this.propertyDataGet(propertyId));
  }

  abstract propertyDataSet(
    propertyId: string,
    data: Record<string, unknown>
  ): void;

  abstract propertyDataTypeGet(propertyId: string): TypeInstance | undefined;

  propertyDataTypeGet$(
    propertyId: string
  ): ReadonlySignal<TypeInstance | undefined> {
    return computed(() => this.propertyDataTypeGet(propertyId));
  }

  abstract propertyDelete(id: string): void;

  abstract propertyDuplicate(propertyId: string): string | undefined;

  abstract propertyMetaGet(type: string): PropertyMetaConfig | undefined;

  abstract propertyNameGet(propertyId: string): string;

  propertyNameGet$(propertyId: string): ReadonlySignal<string | undefined> {
    return computed(() => this.propertyNameGet(propertyId));
  }

  abstract propertyNameSet(propertyId: string, name: string): void;

  propertyReadonlyGet(_propertyId: string): boolean {
    return false;
  }

  propertyReadonlyGet$(propertyId: string): ReadonlySignal<boolean> {
    return computed(() => this.propertyReadonlyGet(propertyId));
  }

  abstract propertyTypeGet(propertyId: string): string | undefined;

  propertyTypeGet$(propertyId: string): ReadonlySignal<string | undefined> {
    return computed(() => this.propertyTypeGet(propertyId));
  }

  abstract propertyTypeSet(propertyId: string, type: string): void;

  abstract rowAdd(
    position: InsertToPosition | number,
    group?: RowAddGroup
  ): string;

  abstract rowDelete(ids: string[]): void;

  abstract rowMove(rowId: string, position: InsertToPosition): void;

  abstract viewDataAdd(viewData: DataViewDataType): string;

  abstract viewDataDelete(viewId: string): void;

  abstract viewDataDuplicate(id: string): string;

  abstract viewDataGet(viewId: string): DataViewDataType | undefined;

  viewDataGet$(viewId: string): ReadonlySignal<DataViewDataType | undefined> {
    return computed(() => this.viewDataGet(viewId));
  }

  abstract viewDataMoveTo(id: string, position: InsertToPosition): void;

  abstract viewDataUpdate<ViewData extends DataViewDataType>(
    id: string,
    updater: (data: ViewData) => Partial<ViewData>
  ): void;

  abstract viewMetaGet(type: string): ViewMeta;

  viewMetaGet$(type: string): ReadonlySignal<ViewMeta | undefined> {
    return computed(() => this.viewMetaGet(type));
  }

  abstract viewMetaGetById(viewId: string): ViewMeta | undefined;

  viewMetaGetById$(viewId: string): ReadonlySignal<ViewMeta | undefined> {
    return computed(() => this.viewMetaGetById(viewId));
  }

  fixedProperties$ = computed(() => {
    return this.allPropertyMetas$.value
      .filter(v => v.config.fixed)
      .map(v => v.type);
  });
  fixedPropertySet = computed(() => {
    return new Set(this.fixedProperties$.value);
  });

  protected abstract getNormalPropertyAndIndex(propertyId: string):
    | {
        column: ColumnDataType<Record<string, unknown>>;
        index: number;
      }
    | undefined;

  isFixedProperty(propertyId: string) {
    if (this.isWorkspaceProperty(propertyId)) return true;
    if (this.fixedPropertySet.value.has(propertyId)) {
      return true;
    }
    const result = this.getNormalPropertyAndIndex(propertyId);
    if (result) {
      return this.fixedPropertySet.value.has(result.column.type);
    }
    return false;
  }

  /**
   * Tear down anything the source subscribed to (e.g. external observers).
   * No-op by default — the inline blob source holds no subscriptions. The
   * owning block calls this when it rebuilds the source or disconnects.
   */
  dispose(): void {}
}
