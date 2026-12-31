import type {
  ColumnDataType,
  ColumnUpdater,
  DatabaseBlockModel,
  ParagraphBlockModel,
} from '@labre/affine-model';
import { getSelectedModelsCommand } from '@labre/affine-shared/commands';
import {
  insertPositionToIndex,
  type InsertToPosition,
} from '@labre/affine-shared/utils';
import {
  addViewWithBoardProperty,
  type CalculationStatus,
  EditorHostKey,
  type PropertyMetaConfig,
  type TypeInstance,
  viewDefaultName,
  wordingOf,
} from '@labre/affine-database-engine';
import { propertyPresets } from '@labre/affine-database-engine/property-presets';
import type { BlockStdScope, EditorHost } from '@labre/std';
import { type BlockModel, nanoid } from '@labre/store';
import { computed, signal } from '@preact/signals-core';

import { getIcon } from './block-icons.js';
import { HostedDataSourceBase } from './external-data-source.js';
import { formulaCalculationStatus } from './properties/formula/values.js';
import {
  databaseBlockProperties,
  databasePropertyConverts,
} from './properties/index.js';
import { readStoredCellValue } from './properties/stored-shapes.js';
import {
  DATABASE_PROPERTY_BLOCK_TYPE,
  DATABASE_PROPERTY_DEFAULT_NAME,
} from './translations.js';
import { canTurnIntoSource, turnBlocksIntoSource } from './turn-into-source.js';
import {
  addProperty,
  copyCellsByProperty,
  deleteRows,
  getCell,
  getProperty,
  updateCell,
  updateCells,
  updateProperty,
} from './utils/block-utils.js';

/**
 * A column's data with every `options[].id` renewed (select, multi-select),
 * and the mapping its cell values (an option id or a list of them) go
 * through. Data without options comes back as is, with an identity remap.
 */
function withFreshOptionIds(data: Record<string, unknown>): {
  data: Record<string, unknown>;
  remap: (value: unknown) => unknown;
} {
  const options = data.options;
  if (!Array.isArray(options)) {
    return { data, remap: value => value };
  }
  const ids = new Map<unknown, string>(
    options.map((option: { id: unknown }) => [option.id, nanoid()])
  );
  const renew = (value: unknown) =>
    typeof value === 'string' ? (ids.get(value) ?? value) : value;
  return {
    data: {
      ...data,
      options: options.map((option: { id: unknown }) => ({
        ...option,
        id: ids.get(option.id),
      })),
    },
    remap: value => (Array.isArray(value) ? value.map(renew) : renew(value)),
  };
}

type SpacialProperty = {
  valueSet: (rowId: string, propertyId: string, value: unknown) => void;
  valueGet: (rowId: string, propertyId: string) => unknown;
};

/**
 * The inline blob source: rows are the block's children, cells/columns live in
 * the model blob. It implements the {@link HostedDataSourceBase} data
 * contract by reading blocksuite signals directly, so it never needs to bump
 * `revision` — reactivity is automatic.
 */
export class DatabaseBlockDataSource extends HostedDataSourceBase {
  spacialProperties: Record<string, SpacialProperty> = {
    'created-time': {
      valueSet: () => {},
      valueGet: (rowId: string) => {
        const model = this.getModelById(rowId) as ParagraphBlockModel;
        if (!model) {
          return null;
        }
        return model.props['meta:createdAt'];
      },
    },
    'created-by': {
      valueSet: () => {},
      valueGet: (rowId: string) => {
        const model = this.getModelById(rowId) as
          | ParagraphBlockModel
          | undefined;
        return model ? model.props['meta:createdBy'] : null;
      },
    },
    type: {
      valueSet: () => {},
      valueGet: (rowId: string) => {
        const model = this.getModelById(rowId);
        if (!model) {
          return;
        }
        return getIcon(model);
      },
    },
    title: {
      valueSet: () => {},
      valueGet: (rowId: string) => {
        const model = this.getModelById(rowId);
        if (!model) {
          return;
        }
        return model.text;
      },
    },
  };

  isSpacialProperty(propertyType: string): boolean {
    return this.spacialProperties[propertyType] !== undefined;
  }

  spacialValueGet(
    rowId: string,
    propertyId: string,
    propertyType: string
  ): unknown {
    return this.spacialProperties[propertyType]?.valueGet(rowId, propertyId);
  }

  static externalProperties = signal<PropertyMetaConfig[]>([]);
  static propertiesList = computed(() => {
    return [
      ...Object.values(databaseBlockProperties),
      ...this.externalProperties.value,
    ];
  });
  static propertiesMap = computed(() => {
    return Object.fromEntries(
      this.propertiesList.value.map(v => [v.type, v as PropertyMetaConfig])
    );
  });

  private _batch = 0;

  constructor(
    model: DatabaseBlockModel,
    init?: (dataSource: DatabaseBlockDataSource) => void
  ) {
    super(model);
    init?.(this); // allow external initialisation
  }

  private _runCapture() {
    if (this._batch) {
      return;
    }

    this._batch = requestAnimationFrame(() => {
      this.doc.captureSync();
      this._batch = 0;
    });
  }

  private getModelById(rowId: string): BlockModel | undefined {
    return this._model.children[this._model.childMap.value.get(rowId) ?? -1];
  }

  /** The author's words at a gesture; English without an editor. */
  private get wording() {
    return wordingOf(this.serviceGet(EditorHostKey)?.std);
  }

  // The seed is said once, at the gesture: a stored name is never translated.
  private newPropertyName(
    prefix = this.wording(DATABASE_PROPERTY_DEFAULT_NAME)
  ): string {
    let i = 1;
    const hasSameName = (name: string) => {
      return this._model.props.columns$.value.some(
        column => column.name === name
      );
    };
    while (true) {
      let name = i === 1 ? prefix : `${prefix} ${i}`;
      if (!hasSameName(name)) {
        return name;
      }
      i++;
    }
  }

  // --- data contract (read) ------------------------------------------------

  protected getRows(): string[] {
    return this._model.children.map(v => v.id);
  }

  protected getProperties(): string[] {
    const fixedPropertiesSet = new Set(this.fixedProperties$.value);
    const properties: string[] = [];
    this._model.props.columns$.value.forEach(column => {
      if (fixedPropertiesSet.has(column.type)) {
        fixedPropertiesSet.delete(column.type);
      }
      properties.push(column.id);
    });

    return [...fixedPropertiesSet, ...properties];
  }

  protected getPropertyMetas(): PropertyMetaConfig[] {
    return DatabaseBlockDataSource.propertiesList.value as PropertyMetaConfig[];
  }

  protected getCellValue(rowId: string, propertyId: string): unknown {
    if (this.isSpacialProperty(propertyId)) {
      return this.spacialValueGet(rowId, propertyId, propertyId);
    }
    const type = this.propertyTypeGet(propertyId);
    if (!type) {
      return;
    }
    if (this.isSpacialProperty(type)) {
      return this.spacialValueGet(rowId, propertyId, type);
    }
    const meta = this.propertyMetaGet(type);
    if (!meta) {
      return;
    }
    return readStoredCellValue(
      type,
      meta.config.rawValue,
      getCell(this._model, rowId, propertyId)?.value
    );
  }

  protected override getNormalPropertyAndIndex(propertyId: string):
    | {
        column: ColumnDataType<Record<string, unknown>>;
        index: number;
      }
    | undefined {
    const index = this._model.props.columns$.value.findIndex(
      v => v.id === propertyId
    );
    if (index >= 0) {
      const column = this._model.props.columns$.value[index];
      if (!column) {
        return;
      }
      return {
        column,
        index,
      };
    }
    return;
  }

  private getPropertyAndIndex(propertyId: string):
    | {
        column: ColumnDataType<Record<string, unknown>>;
        index: number;
      }
    | undefined {
    const result = this.getNormalPropertyAndIndex(propertyId);
    if (result) {
      return result;
    }
    if (this.isFixedProperty(propertyId)) {
      const meta = this.propertyMetaGet(propertyId);
      if (!meta) {
        return;
      }
      const defaultData = meta.config.fixed?.defaultData ?? {};
      return {
        column: {
          data: defaultData,
          id: propertyId,
          type: propertyId,
          name: meta.config.nameWording
            ? this.wording(meta.config.nameWording)
            : meta.config.name,
        },
        index: -1,
      };
    }
    return undefined;
  }

  protected getPropertyData(propertyId: string): Record<string, unknown> {
    const result = this.getPropertyAndIndex(propertyId);
    if (!result) {
      return {};
    }
    return result.column.data;
  }

  protected getPropertyDataType(propertyId: string): TypeInstance | undefined {
    const result = this.getPropertyAndIndex(propertyId);
    if (!result) {
      return;
    }
    const { column } = result;
    const meta = this.propertyMetaGet(column.type);
    if (!meta) {
      return;
    }
    return meta.config?.jsonValue.type({
      data: column.data,
      dataSource: this,
    });
  }

  protected getPropertyName(propertyId: string): string {
    if (propertyId === 'type') {
      return this.wording(DATABASE_PROPERTY_BLOCK_TYPE);
    }
    const result = this.getPropertyAndIndex(propertyId);
    if (!result) {
      return '';
    }
    return result.column.name;
  }

  protected getPropertyType(propertyId: string): string | undefined {
    if (propertyId === 'type') {
      return 'image';
    }
    const result = this.getPropertyAndIndex(propertyId);
    if (!result) {
      return;
    }
    return result.column.type;
  }

  override propertyReadonlyGet(propertyId: string): boolean {
    if (propertyId === 'type') return true;
    return super.propertyReadonlyGet(propertyId);
  }

  propertyMetaGet(type: string): PropertyMetaConfig | undefined {
    return DatabaseBlockDataSource.propertiesMap.value[type];
  }

  /**
   * A measure (statistic, chart) over a formula column is not definitive
   * while one of its rows fails. Inline only: a host source answers its own
   * status with `formulaCalculationStatus` and `formulaInputsOf`.
   */
  calculationStatus(propertyIds: readonly string[]): CalculationStatus {
    return formulaCalculationStatus(this, propertyIds);
  }

  // --- data contract (mutations) ------------------------------------------

  private updateProperty(id: string, updater: ColumnUpdater) {
    const result = this.getPropertyAndIndex(id);
    if (!result) {
      return;
    }
    const { column: prevColumn, index } = result;
    this._model.store.transact(() => {
      if (index >= 0) {
        const result = updater(prevColumn);
        this._model.props.columns[index] = { ...prevColumn, ...result };
      } else {
        const result = updater(prevColumn);
        this._model.props.columns = [
          ...this._model.props.columns,
          { ...prevColumn, ...result },
        ];
      }
    });
    return id;
  }

  cellValueChange(rowId: string, propertyId: string, value: unknown): void {
    this._runCapture();

    const type = this.propertyTypeGet(propertyId);
    if (type == null) {
      return;
    }
    const update = this.propertyMetaGet(type)?.config.rawValue.setValue;
    const old = this.cellValueGet(rowId, propertyId);
    const updateFn =
      update ??
      (({ setValue, newValue }) => {
        setValue(newValue);
      });
    updateFn({
      value: old,
      data: this.propertyDataGet(propertyId),
      dataSource: this,
      newValue: value,
      setValue: newValue => {
        if (this._model.props.columns$.value.some(v => v.id === propertyId)) {
          updateCell(this._model, rowId, {
            columnId: propertyId,
            value: newValue,
          });
        }
      },
    });
  }

  propertyAdd(
    insertToPosition: InsertToPosition,
    ops?: {
      type?: string;
      name?: string;
    }
  ): string | undefined {
    this.doc.captureSync();
    const { type, name } = ops ?? {};
    const property = this.propertyMetaGet(
      type ?? propertyPresets.multiSelectPropertyConfig.type
    );
    if (!property) {
      return;
    }
    const result = addProperty(
      this._model,
      insertToPosition,
      property.create(this.newPropertyName(name))
    );
    return result;
  }

  propertyDataSet(propertyId: string, data: Record<string, unknown>): void {
    this._runCapture();
    this.updateProperty(propertyId, () => ({ data }));
  }

  propertyDelete(id: string): void {
    if (this.isFixedProperty(id)) {
      return;
    }
    this.doc.captureSync();
    const index = this._model.props.columns.findIndex(v => v.id === id);
    if (index < 0) return;

    this.doc.transact(() => {
      this._model.props.columns = this._model.props.columns.filter(
        (_, i) => i !== index
      );
    });
  }

  propertyDuplicate(propertyId: string): string | undefined {
    if (this.doc.readonly || this.isFixedProperty(propertyId)) {
      return;
    }
    this.doc.captureSync();
    const currentSchema = getProperty(this._model, propertyId);
    if (!currentSchema) {
      return;
    }
    const { id: copyId, ...nonIdProps } = currentSchema;
    const names = new Set(this._model.props.columns$.value.map(v => v.name));
    let index = 1;
    while (names.has(`${nonIdProps.name}(${index})`)) {
      index++;
    }
    // The copy's options get their own ids, and its cells follow them: two
    // columns sharing an option id would read as one tag to anything keyed
    // by it (a host merging bases, a filter or group moved across columns).
    const { data, remap } = withFreshOptionIds(nonIdProps.data);
    const schema = {
      ...nonIdProps,
      data,
      name: `${nonIdProps.name}(${index})`,
    };
    // One transaction: the column and its cells are one undo step.
    let id = '';
    this.doc.transact(() => {
      id = addProperty(
        this._model,
        {
          before: false,
          id: propertyId,
        },
        schema
      );
      copyCellsByProperty(this._model, copyId, id, remap);
    });
    return id;
  }

  propertyNameSet(propertyId: string, name: string): void {
    this.doc.captureSync();
    this.updateProperty(propertyId, () => ({ name }));
  }

  propertyTypeSet(propertyId: string, toType: string): void {
    if (this.isFixedProperty(propertyId)) {
      return;
    }
    const meta = this.propertyMetaGet(toType);
    if (!meta) {
      return;
    }
    const currentType = this.propertyTypeGet(propertyId);
    const currentData = this.propertyDataGet(propertyId);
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
      property: meta.config.propertyData.default(),
      cells: currentCells.map(() => undefined),
    };
    this.doc.captureSync();
    updateProperty(this._model, propertyId, () => ({
      type: toType,
      data: result.property,
    }));
    const cells: Record<string, unknown> = {};
    currentCells.forEach((value, i) => {
      if (value != null || result.cells[i] != null) {
        const rowId = rows[i];
        if (rowId) {
          cells[rowId] = result.cells[i];
        }
      }
    });
    updateCells(this._model, propertyId, cells);
  }

  rowAdd(insertPosition: InsertToPosition | number): string {
    this.doc.captureSync();
    const index =
      typeof insertPosition === 'number'
        ? insertPosition
        : insertPositionToIndex(insertPosition, this._model.children);
    return this.doc.addBlock('affine:paragraph', {}, this._model.id, index);
  }

  rowDeleted(rowId: string): boolean {
    return !this._model.childMap.value.has(rowId);
  }

  rowDelete(ids: string[]): void {
    this.doc.captureSync();
    for (const id of ids) {
      const block = this.doc.getBlock(id);
      if (block) {
        this.doc.deleteBlock(block.model);
      }
    }
    deleteRows(this._model, ids);
  }

  rowMove(rowId: string, position: InsertToPosition): void {
    const model = this.doc.getModelById(rowId);
    if (model) {
      const index = insertPositionToIndex(position, this._model.children);
      const target = this._model.children[index];
      if (target?.id === rowId) {
        return;
      }
      this.doc.moveBlocks([model], this._model, target);
    }
  }
}

/**
 * `std` names the first view in the author's language (`viewDefaultName`),
 * at the gesture; absent, the preset's English name, as in 0.48. `rows` empty
 * rows come with it: 3 as in 0.48, none for a database whose source is still
 * to be chosen (the creation popover, ADR 0035 amendment of 2026-10-28).
 */
export const databaseViewInitTemplate = (
  datasource: DatabaseBlockDataSource,
  viewType: string,
  std?: BlockStdScope,
  rows = 3
) => {
  Array.from({ length: rows }).forEach(() => {
    datasource.rowAdd('end');
  });
  addViewWithBoardProperty(datasource, viewType, wordingOf(std), () =>
    datasource.viewManager.viewAdd(
      viewType,
      viewDefaultName(datasource.viewMetaGet(viewType), std)
    )
  );
};
/**
 * "Create Table": the selected blocks become a database's rows. Under a host
 * that requires a source they become a source of the host's instead
 * (`turnBlocksIntoSource`, ADR 0035 amendment of 2026-10-29), never a
 * native database it would show read-only.
 */
export const convertToDatabase = (host: EditorHost, viewType: string) => {
  const [_, ctx] = host.std.command.exec(getSelectedModelsCommand, {
    types: ['block', 'text'],
  });
  const { selectedModels } = ctx;
  const firstModel = selectedModels?.[0];
  if (!firstModel) return;

  if (canTurnIntoSource(host.std)) {
    turnBlocksIntoSource(host.std, selectedModels, viewType)
      .then(written => {
        if (written) host.selection.clear();
      })
      .catch(console.error);
    return;
  }

  host.store.captureSync();

  const parentModel = host.store.getParent(firstModel);
  if (!parentModel) {
    return;
  }

  const id = host.store.addBlock(
    'affine:database',
    {},
    parentModel,
    parentModel.children.indexOf(firstModel)
  );
  const databaseModel = host.store.getBlock(id)?.model as
    | DatabaseBlockModel
    | undefined;
  if (!databaseModel) {
    return;
  }
  const datasource = new DatabaseBlockDataSource(databaseModel);
  addViewWithBoardProperty(datasource, viewType, wordingOf(host.std), () =>
    datasource.viewManager.viewAdd(
      viewType,
      viewDefaultName(datasource.viewMetaGet(viewType), host.std)
    )
  );
  host.store.moveBlocks(selectedModels, databaseModel);

  const selectionManager = host.selection;
  selectionManager.clear();
};
