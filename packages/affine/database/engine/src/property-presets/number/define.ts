import { t } from '../../core/logical/type-presets.js';
import { propertyType } from '../../core/property/property-config.js';
import { NumberPropertySchema } from './types.js';
import {
  getLocaleDecimalSeparator,
  parseColumnNumber,
} from './utils/formatter.js';
import { numberLocale } from './utils/locale.js';
import { DATA_VIEW_TYPE_NUMBER } from '../../translations.js';
import { storedNumber } from '../../core/logical/stored-number.js';
export const numberPropertyType = propertyType('number');

export const numberPropertyModelConfig = numberPropertyType.modelConfig({
  name: DATA_VIEW_TYPE_NUMBER[1],
  nameWording: DATA_VIEW_TYPE_NUMBER,
  propertyData: {
    schema: NumberPropertySchema,
    default: () => ({ decimal: 0, format: 'number' }) as const,
  },
  jsonValue: {
    schema: storedNumber().nullable(),
    isEmpty: ({ value }) => value == null,
    type: () => t.number.instance(),
  },
  rawValue: {
    schema: storedNumber().nullable(),
    default: () => null,
    toString: ({ value }) => value?.toString() ?? '',
    fromString: ({ value, data, dataSource }) => {
      const mark = getLocaleDecimalSeparator(numberLocale(dataSource));
      const num = value ? parseColumnNumber(value, data?.format, mark) : NaN;
      return { value: isNaN(num) ? null : num };
    },
    toJson: ({ value }) => value ?? null,
    fromJson: ({ value }) => (typeof value !== 'number' ? null : value),
  },
  // The defaults the cell draws an older column with.
  numberFormat: ({ data }) => ({
    format: data.format ?? 'number',
    decimal: data.decimal ?? 0,
  }),
});
