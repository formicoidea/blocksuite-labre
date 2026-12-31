import type { UniComponent } from '@labre/affine-shared/types';

import type { ColumnNumberText } from '../../property-presets/number/utils/column-number.js';
import type { TypeInstance } from '../logical/type.js';

export type VariableRef = {
  type: 'ref';
  name: string;
};

export type Variable = {
  workspace?: boolean;
  name: string;
  type: TypeInstance;
  propertyType: string;
  id: string;
  icon?: UniComponent;
  /**
   * How the column's numbers are typed and written, asked only by a condition
   * on a number. Absent, a condition reads and shows the bare number.
   */
  numberText?: () => ColumnNumberText;
};
export type Literal = {
  type: 'literal';
  value: unknown;
};
// TODO support VariableRef
export type Value = Literal;
