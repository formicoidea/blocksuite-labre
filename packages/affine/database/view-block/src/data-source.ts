import {
  DatabaseBlockDataSource,
  databasePropertyConverts,
  storedShapeIsReadable,
} from '@labre/affine-database-block';
import {
  DATABASE_PROPERTY_BLOCK_TYPE,
  DATABASE_PROPERTY_DEFAULT_NAME,
} from '@labre/affine-database-block/translations';
import type { ColumnDataType } from '@labre/affine-model';
import {
  followDefaultStore,
  insertPositionToIndex,
  type InsertToPosition,
} from '@labre/affine-shared/utils';
import {
  DataSourceBase,
  type PropertyMetaConfig,
  wordingOf,
} from '@labre/affine-database-engine';
import { propertyPresets } from '@labre/affine-database-engine/property-presets';
import { BlockSuiteError } from '@labre/global/exceptions';
import type { EditorHost } from '@labre/std';
import type { Block, Doc, Store } from '@labre/store';
import { Subject } from 'rxjs';

import type { BlockMeta } from './block-meta/base.js';
import { blockMetaMap } from './block-meta/index.js';
import { queryBlockAllColumnMap, queryBlockColumns } from './columns/index.js';
import type { DataViewBlockModel } from './data-view-model.js';

export type BlockQueryDataSourceConfig = {
  type: keyof typeof blockMetaMap;
};

// ponytail: never ported to the signal-based engine (upstream carries the same
// FIXME): `viewManager`, `rows$`, `properties$`, `viewDataList$` and the other
// abstract members of `DataSourceBase` are missing, so `DataViewRootUILogic`
// cannot run on it. The block therefore draws a placeholder and never builds
// this source on render (#745, ADR 0035 amendment of 2026-11-24); only the
// block's public `dataSource` getter still does. Upgrade: port it the way
// `DatabaseBlockDataSource` is written, which needs an ADR first.
// @ts-expect-error FIXME: ts error
export class BlockQueryDataSource extends DataSourceBase {
  private readonly columnMetaMap = new Map<
    string,
    PropertyMetaConfig<any, any, any>
  >();

  private readonly meta: BlockMeta;

  blockMap = new Map<string, Block>();

  docDisposeMap = new Map<string, () => void>();

  slots = {
    update: new Subject(),
  };

  private get blocks() {
    return [...this.blockMap.values()];
  }

  get properties(): string[] {
    return [
      ...this.meta.properties.map(v => v.key),
      ...this.block.props.columns.map(v => v.id),
    ];
  }

  get propertyMetas(): PropertyMetaConfig[] {
    return queryBlockColumns as PropertyMetaConfig[];
  }

  get rows(): string[] {
    return this.blocks.map(v => v.id);
  }

  get workspace() {
    return this.host.store.workspace;
  }

  constructor(
    private readonly host: EditorHost,
    private readonly block: DataViewBlockModel,
    config: BlockQueryDataSourceConfig
  ) {
    super();
    this.meta = blockMetaMap[config.type];
    for (const property of this.meta.properties) {
      this.columnMetaMap.set(property.metaConfig.type, property.metaConfig);
    }
    this.workspace.docs.forEach(doc => this._follow(doc));
    this.workspace.slots.docListUpdated.subscribe(() => {
      this.workspace.docs.forEach(doc => {
        if (!this.docDisposeMap.has(doc.id)) {
          this._follow(doc);
        }
      });
      this.docDisposeMap.forEach((_, id) => {
        if (!this.workspace.docs.has(id)) {
          this.docDisposeMap.get(id)?.();
          this.docDisposeMap.delete(id);
        }
      });
    });
  }

  private getProperty(propertyId: string) {
    const property = this.meta.properties.find(v => v.key === propertyId);
    if (!property) {
      throw new BlockSuiteError(
        BlockSuiteError.ErrorCode.ValueNotExists,
        `property ${propertyId} not found`
      );
    }
    return property;
  }

  private newColumnName() {
    const seed = wordingOf(this.host.std)(DATABASE_PROPERTY_DEFAULT_NAME);
    let i = 1;
    while (
      this.block.props.columns.some(column => column.name === `${seed} ${i}`)
    ) {
      i++;
    }
    return `${seed} ${i}`;
  }

  cellValueChange(rowId: string, propertyId: string, value: unknown): void {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      // A nested prop write goes through the props proxy with its own origin,
      // which the undo manager does not track: transact makes it undoable.
      this.block.store.transact(() => {
        this.block.props.cells[rowId] = {
          ...this.block.props.cells[rowId],
          [propertyId]: value,
        };
      });
      return;
    }
    const block = this.blockMap.get(rowId);
    if (block) {
      this.meta.properties
        .find(v => v.key === propertyId)
        ?.set?.(block.model, value);
    }
  }

  cellValueGet(rowId: string, propertyId: string): unknown {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      const value = this.block.props.cells[rowId]?.[propertyId];
      const rawValue = this.propertyMetaGet(viewColumn.type)?.config.rawValue;
      if (value === undefined || !rawValue) {
        return value;
      }
      // A stored value its column rejects (a type changed, an import, a peer
      // on another version) reads as the default and is never rewritten: a
      // newer peer may understand it, and nothing is written on load (same
      // rule as `DatabaseBlockDataSource.getCellValue`, #656). A shape a
      // reader still reads (a rich-text string) is read as stored.
      return rawValue.schema.safeParse(value).success ||
        storedShapeIsReadable(viewColumn.type, value)
        ? value
        : rawValue.default();
    }
    const block = this.blockMap.get(rowId);
    if (block) {
      return this.getProperty(propertyId)?.get(block.model);
    }
    return;
  }

  getViewColumn(id: string) {
    return this.block.props.columns.find(v => v.id === id);
  }

  /**
   * A document's matching blocks, read from its default store while one is
   * open (#746, ADR 0057): once a host releases it, its blocks leave
   * `blockMap` (they were the released store's), and this source attaches
   * again when the document is opened again. It never builds a default
   * store, which is the host's to open and close: the base built one for
   * every document of the workspace, a closed one included. A document
   * nobody has open is not listed.
   */
  private _follow(doc: Doc) {
    this.docDisposeMap.set(
      doc.id,
      followDefaultStore(doc, store => this.listenToDoc(store))
    );
  }

  /** Read `doc`'s matching blocks and follow them; answers the undo. */
  listenToDoc(doc: Store) {
    const own = new Set<string>();
    for (const block of Object.values(doc.blocks.peek())) {
      if (this.meta.selector(block)) {
        this.blockMap.set(block.id, block);
        own.add(block.id);
      }
    }
    const subscription = doc.slots.blockUpdated.subscribe(v => {
      if (v.type === 'add') {
        const blockById = doc.getBlock(v.id);
        if (blockById && this.meta.selector(blockById)) {
          this.blockMap.set(v.id, blockById);
          own.add(v.id);
        }
      } else if (v.type === 'delete') {
        this.blockMap.delete(v.id);
        own.delete(v.id);
      }
      this.slots.update.next(undefined);
    });
    return () => {
      subscription.unsubscribe();
      own.forEach(id => this.blockMap.delete(id));
      this.slots.update.next(undefined);
    };
  }

  propertyAdd(
    insertToPosition: InsertToPosition,
    ops?: {
      type?: string;
      name?: string;
    }
  ): string {
    const { type } = ops ?? {};
    const doc = this.block.store;
    doc.captureSync();
    const column = DatabaseBlockDataSource.propertiesMap.value[
      type ?? propertyPresets.multiSelectPropertyConfig.type
    ].create(this.newColumnName());

    const id = doc.workspace.idGenerator();
    if (this.block.props.columns.some(v => v.id === id)) {
      return id;
    }
    doc.transact(() => {
      const col: ColumnDataType = {
        ...column,
        id,
      };
      this.block.props.columns.splice(
        insertPositionToIndex(insertToPosition, this.block.props.columns),
        0,
        col
      );
    });
    return id;
  }

  propertyDataGet(propertyId: string): Record<string, unknown> {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      return viewColumn.data;
    }
    const property = this.getProperty(propertyId);
    return (
      property.getColumnData?.(this.blocks[0].model) ??
      property.metaConfig.config.propertyData.default()
    );
  }

  propertyDataSet(propertyId: string, data: Record<string, unknown>): void {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      viewColumn.data = data;
    }
  }

  propertyDelete(_id: string): void {
    const index = this.block.props.columns.findIndex(v => v.id === _id);
    if (index >= 0) {
      // Same origin trap as `cellValueChange`.
      this.block.store.transact(() => {
        this.block.props.columns.splice(index, 1);
      });
    }
  }

  propertyDuplicate(_columnId: string): string | undefined {
    throw new Error('Method not implemented.');
  }

  propertyMetaGet(type: string): PropertyMetaConfig {
    const meta = this.columnMetaMap.get(type);
    if (meta) {
      return meta;
    }
    return queryBlockAllColumnMap[type];
  }

  propertyNameGet(propertyId: string): string {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      return viewColumn.name;
    }
    if (propertyId === 'type') {
      return wordingOf(this.host.std)(DATABASE_PROPERTY_BLOCK_TYPE);
    }
    return this.getProperty(propertyId)?.name ?? '';
  }

  propertyNameSet(propertyId: string, name: string): void {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      viewColumn.name = name;
    }
  }

  override propertyReadonlyGet(propertyId: string): boolean {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      return false;
    }
    if (propertyId === 'type') return true;
    return this.getProperty(propertyId)?.set == null;
  }

  propertyTypeGet(propertyId: string): string {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      return viewColumn.type;
    }
    if (propertyId === 'type') {
      return 'image';
    }
    return this.getProperty(propertyId).metaConfig.type;
  }

  propertyTypeSet(propertyId: string, toType: string): void {
    const viewColumn = this.getViewColumn(propertyId);
    if (viewColumn) {
      const currentType = viewColumn.type;
      const currentData = viewColumn.data;
      const rows = this.rows$.value;
      const currentCells = rows.map(rowId =>
        this.cellValueGet(rowId, propertyId)
      );
      const convertFunction = databasePropertyConverts.find(
        v => v.from === currentType && v.to === toType
      )?.convert;
      const result = convertFunction?.(
        currentData as any,

        currentCells as any
      ) ?? {
        property:
          DatabaseBlockDataSource.propertiesMap.value[
            toType
          ].config.propertyData.default(),
        cells: currentCells.map(() => undefined),
      };
      this.block.store.captureSync();
      viewColumn.type = toType;
      viewColumn.data = result.property;
      currentCells.forEach((value, i) => {
        if (value != null || result.cells[i] != null) {
          this.block.props.cells[rows[i]] = {
            ...this.block.props.cells[rows[i]],
            [propertyId]: result.cells[i],
          };
        }
      });
    }
  }

  rowAdd(_insertPosition: InsertToPosition | number): string {
    throw new Error('Method not implemented.');
  }

  rowDelete(_ids: string[]): void {
    throw new Error('Method not implemented.');
  }

  rowMove(_rowId: string, _position: InsertToPosition): void {}
}
