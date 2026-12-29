import type { MenuConfig } from '@labre/affine-components/context-menu';
import type { Disposable } from '@labre/global/disposable';
import type { ZodType } from 'zod';

import type { NumberPropertyDataType } from '../../property-presets/number/types.js';
import type { DataSource } from '../data-source/base.js';
import type { TypeInstance } from '../logical/type.js';
import type { Wording } from '../utils/wording.js';
import type { Property } from '../view-manager/property.js';
import { type ChromeWording } from '@labre/affine-shared/services';

export type WithCommonPropertyConfig<T = {}> = T & {
  dataSource: DataSource;
};
export type GetPropertyDataFromConfig<T> =
  T extends PropertyConfig<infer R, any, any> ? R : never;
export type GetRawValueFromConfig<T> =
  T extends PropertyConfig<any, infer R, any> ? R : never;
export type GetJsonValueFromConfig<T> =
  T extends PropertyConfig<any, any, infer R> ? R : never;
export type PropertyConfig<Data, RawValue = unknown, JsonValue = unknown> = {
  name: string;
  /**
   * {@link name} as a key with its English fallback (#572): the type's name
   * in the host's language, in every type menu and as the name a new
   * property is given (written resolved, at the gesture).
   */
  nameWording?: ChromeWording;
  hide?: boolean;
  propertyData: {
    schema: ZodType<Data>;
    default: () => Data;
  };
  rawValue: {
    schema: ZodType<RawValue>;
    default: () => RawValue;
    /**
     * `dataSource` is optional (#742): a view's cell passes it, so a text
     * type can resolve what it stores by reference (a linked doc's title);
     * a caller outside a view (an adapter, a standalone cell) has none, and
     * a type written before 4.4 never reads it.
     */
    toString: (config: {
      value: RawValue;
      data: Data;
      dataSource?: DataSource;
    }) => string;
    /**
     * `oldValue` (ADR 0062) is the cell's current value when the caller
     * has one (`Property.valueSetFromString`): a type that cannot read the
     * text yet (its options still loading) returns it as is, and an
     * unchanged value is never written.
     */
    fromString: (
      config: WithCommonPropertyConfig<{
        value: string;
        data: Data;
        oldValue?: RawValue;
      }>
    ) => {
      value: unknown;
      data?: Record<string, unknown>;
    };
    toJson: (
      config: WithCommonPropertyConfig<{
        value: RawValue;
        data: Data;
      }>
    ) => JsonValue;
    /**
     * `oldValue` (ADR 0062) is the cell's current value when the caller
     * writes one cell (`Cell.jsonValueSet`): a type whose raw value holds
     * more than its json (a relation's link keys) merges into it.
     */
    fromJson?: (
      config: WithCommonPropertyConfig<{
        value: JsonValue;
        data: Data;
        oldValue?: RawValue;
      }>
    ) => RawValue | undefined;
    setValue?: (
      config: WithCommonPropertyConfig<{
        data: Data;
        value: RawValue;
        newValue: RawValue;
        setValue: (value: RawValue) => void;
      }>
    ) => void;
    onUpdate?: (
      config: WithCommonPropertyConfig<{
        value: RawValue;
        data: Data;
        callback: () => void;
      }>
    ) => Disposable;
  };
  jsonValue: {
    schema: ZodType<JsonValue>;
    type: (
      config: WithCommonPropertyConfig<{
        data: Data;
      }>
    ) => TypeInstance;
    isEmpty: (
      config: WithCommonPropertyConfig<{
        value: JsonValue;
      }>
    ) => boolean;
  };
  fixed?: {
    defaultData: Data;
    defaultOrder?: 'start' | 'end';
    defaultShow?: boolean;
  };
  minWidth?: number;
  /**
   * `false`: the cell holds no free text (a tag, a relation, ADR 0062). A
   * key typed on the selected table cell opens its editor, which takes the
   * typed keys as its search (`consumeTypingDraft`); keys no editor took
   * are dropped, never written as text (`handleCharStartEdit`).
   */
  freeText?: false;
  /**
   * The type's own settings in the property menu (ADR 0062): entries drawn
   * right after "Type", wherever the menu opens (a column header, the
   * properties list). Shown only while the property's data and name can be
   * written (`dataCanSet`, `nameCanSet`), the rule the date mode follows;
   * read again at each render, so an entry follows the signals it reads.
   * One hook for every type: shared menu code holds no per-type branch.
   */
  menu?: (config: { property: Property; wording: Wording }) => MenuConfig[];
  /**
   * The number format every value of this column is written in, so what is
   * computed over them (a footer's total) keeps it. `undefined`, or no hook:
   * no single format, and the total is a bare number.
   */
  numberFormat?: (config: {
    data: Data;
    rawValues: readonly (RawValue | undefined)[];
  }) => NumberPropertyDataType | undefined;
  addGroup?: (
    config: WithCommonPropertyConfig<{
      text: string;
      oldData: Data;
    }>
  ) => Data;
};

export type DVJSON =
  | null
  | number
  | string
  | boolean
  | DVJSON[]
  | {
      [k: string]: DVJSON;
    };
