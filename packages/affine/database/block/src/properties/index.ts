import { propertyPresets } from '@labre/affine-database-engine/property-presets';

import { createdTimeColumnConfig } from './created-time/cell-renderer.js';
import { formulaColumnConfig } from './formula/cell-renderer.js';
import { linkColumnConfig } from './link/cell-renderer.js';
import { richTextColumnConfig } from './rich-text/cell-renderer.js';
import { titleColumnConfig } from './title/cell-renderer.js';

export { formulaUsesSeries } from '@labre/affine-database-engine';
export * from './converts.js';
export { formulaColumnConfig } from './formula/cell-renderer.js';
export { openFormulaEditor } from './formula/menu.js';
export {
  evaluateFormulaCell,
  formulaCalculationStatus,
  formulaInputsOf,
  FORMULA_TYPE,
  formulaPropertiesOf,
  type FormulaPropertyData,
  FormulaReaderKey,
  readFormulaDefinition,
} from './formula/values.js';
export { hostedRelationColumnConfig } from './relation/cell-renderer.js';
export {
  readRelationLinks,
  type RelationHost,
  type RelationHostItem,
  type RelationHostProperty,
  relationHostOf,
  relationHostOfView,
  type RelationLink,
  type RelationPropertyData,
  type RelationValue,
} from './relation/host.js';
export {
  readRollupCalculation,
  readRollupValue,
  ROLLUP_CALCULATIONS,
  type RollupCalculation,
  rollupCalculationsFor,
  type RollupValue,
  type RollupValueKind,
  rollupValueKind,
} from './rollup/calculations.js';
export { hostedRollupColumnConfig } from './rollup/cell-renderer.js';
export type { RollupPropertyData } from './rollup/define.js';
export { storedShapeIsReadable } from './stored-shapes.js';
export { hostedTextColumnConfig } from './text/hosted.js';
export { hostedTitleColumnConfig } from './title/hosted.js';
const {
  checkboxPropertyConfig,
  datePropertyConfig,
  multiSelectPropertyConfig,
  numberPropertyConfig,
  progressPropertyConfig,
  selectPropertyConfig,
} = propertyPresets;
export const databaseBlockProperties = {
  checkboxColumnConfig: checkboxPropertyConfig,
  dateColumnConfig: datePropertyConfig,
  multiSelectColumnConfig: multiSelectPropertyConfig,
  numberColumnConfig: numberPropertyConfig,
  progressColumnConfig: progressPropertyConfig,
  selectColumnConfig: selectPropertyConfig,
  imageColumnConfig: propertyPresets.imagePropertyConfig,
  linkColumnConfig,
  richTextColumnConfig,
  titleColumnConfig,
  createdTimeColumnConfig,
  formulaColumnConfig,
};
