import { format } from 'date-fns/format';
import { parse } from 'date-fns/parse';
import { DATE_MODES } from '@labre/affine-shared/utils';
import zod from 'zod';

import { t } from '../../core/logical/type-presets.js';
import { propertyType } from '../../core/property/property-config.js';
import { DATA_VIEW_TYPE_DATE } from '../../translations.js';
import { storedNumber } from '../../core/logical/stored-number.js';
export const datePropertyType = propertyType('date');
export const datePropertyModelConfig = datePropertyType.modelConfig({
  name: DATA_VIEW_TYPE_DATE[1],
  nameWording: DATA_VIEW_TYPE_DATE,
  propertyData: {
    // `mode` (ADR 0061): what the dates of this property mean, absent for
    // none. Never written by default, so a table that never chose one stays
    // byte-identical; read through `readDateMode`, which takes a mode a newer
    // client appended as none.
    schema: zod.object({ mode: zod.enum(DATE_MODES).optional() }),
    default: () => ({}),
  },
  jsonValue: {
    schema: storedNumber().nullable(),
    isEmpty: () => false,
    type: () => t.date.instance(),
  },
  rawValue: {
    schema: storedNumber().nullable(),
    default: () => null,
    toString: ({ value }) => (value != null ? format(value, 'yyyy-MM-dd') : ''),
    fromString: ({ value }) => {
      const date = parse(value, 'yyyy-MM-dd', new Date());
      return { value: +date };
    },
    toJson: ({ value }) => value,
    fromJson: ({ value }) => value,
  },
});
