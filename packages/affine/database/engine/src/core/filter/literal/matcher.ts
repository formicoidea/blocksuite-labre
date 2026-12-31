import type { ReadonlySignal } from '@preact/signals-core';

import type { ColumnNumberText } from '../../../property-presets/number/utils/column-number.js';
import { typeSystem } from '../../logical/index.js';
import type { TypeInstance } from '../../logical/type.js';
import { allLiteralConfig } from './define.js';
import { type Wording } from '../../utils/wording.js';

export const literalItemsMatcher = {
  getItems: (
    type: TypeInstance,
    value: ReadonlySignal<unknown>,
    onChange: (value: unknown) => void,
    wording?: Wording,
    numberText?: ColumnNumberText
  ) => {
    for (const config of allLiteralConfig) {
      if (typeSystem.unify(type, config.type)) {
        return config.getItems(type, value, onChange, wording, numberText);
      }
    }
    return [];
  },
};
