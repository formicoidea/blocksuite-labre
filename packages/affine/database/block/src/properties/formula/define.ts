import {
  type FormulaResult,
  propertyType,
} from '@labre/affine-database-engine';
import zod from 'zod';

import { DATABASE_TYPE_FORMULA } from '../../translations.js';
import {
  FORMULA_TYPE,
  type FormulaJson,
  formulaJsonType,
  type FormulaPropertyData,
  formulaResultJson,
  formulaResultText,
  readFormulaDefinition,
} from './values.js';

export const formulaColumnType = propertyType(FORMULA_TYPE);

/**
 * Any object: `readFormulaDefinition` reads what it knows, so a definition a
 * newer client writes still parses here and its cell says `version`.
 */
const formulaPropertyDataSchema = zod.object({
  definition: zod
    .custom<FormulaPropertyData['definition']>(
      value => readFormulaDefinition({ definition: value }) !== undefined
    )
    .optional(),
});

/**
 * A formula's value is computed at read (`HostedDataSourceBase.cellValueGet`)
 * and never stored: `propertyReadonlyGet` refuses every write, and the parse
 * helpers here produce nothing to write.
 */
export const formulaPropertyModelConfig = formulaColumnType.modelConfig<
  FormulaPropertyData,
  FormulaResult | undefined,
  FormulaJson
>({
  name: DATABASE_TYPE_FORMULA[1],
  nameWording: DATABASE_TYPE_FORMULA,
  propertyData: {
    schema: formulaPropertyDataSchema,
    default: () => ({}),
  },
  jsonValue: {
    schema: zod.union([
      zod.number(),
      zod.string(),
      zod.boolean(),
      zod.null(),
      zod.array(zod.string()),
    ]),
    isEmpty: ({ value }) =>
      value == null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0),
    type: ({ data, dataSource }) => formulaJsonType(dataSource, data),
  },
  rawValue: {
    schema: zod.custom<FormulaResult | undefined>(() => true),
    default: () => undefined,
    toString: ({ value }) => formulaResultText(value),
    fromString: () => ({ value: undefined }),
    toJson: ({ value }) => formulaResultJson(value),
    fromJson: () => undefined,
  },
});
