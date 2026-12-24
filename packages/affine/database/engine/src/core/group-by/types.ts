import type { UniComponent } from '@labre/affine-shared/types';

import type { TypeInstance, ValueTypeOf } from '../logical/type.js';
import type { Group } from './trait.js';
import type { Wording } from '../utils/say.js';

export interface GroupRenderProps<
  JsonValue = unknown,
  Data extends Record<string, unknown> = Record<string, unknown>,
> {
  group: Group<unknown, JsonValue, Data>;
  readonly: boolean;
}
type AddToGroup<GroupValue, MatchType> = (
  value: GroupValue | null,
  oldValue: ValueTypeOf<MatchType> | null
) => ValueTypeOf<MatchType> | null;
export type GroupNaming = {
  /** The group's key: a month near today is a month, not "Next 30 days". */
  key?: string;
  /** Of the month names; English when absent. */
  locale?: string;
  now?: number;
};
export type GroupLabel<MatchType, GroupValue> = (
  value: GroupValue | null,
  info: {
    type: MatchType;
    wording: Wording;
    propertyName: string;
  } & GroupNaming
) => string;
export type GroupByConfig<
  Data extends NonNullable<unknown> = NonNullable<unknown>,
  MatchType extends TypeInstance = TypeInstance,
  GroupValue = unknown,
> = {
  name: string;
  matchType: MatchType;
  /** `wording` names a group in the host's words; English when absent. */
  groupName: (
    type: MatchType,
    value: GroupValue | null,
    wording?: Wording,
    naming?: GroupNaming
  ) => string;
  /** The words of the group's title, as its view draws them; `groupName` when absent. */
  label?: GroupLabel<MatchType, GroupValue>;
  defaultKeys: (type: MatchType) => {
    key: string;
    value: GroupValue | null;
  }[];
  valuesGroup: (
    value: ValueTypeOf<MatchType> | null,
    type: MatchType,
    now?: number
  ) => {
    key: string;
    value: GroupValue | null;
  }[];
  addToGroup: AddToGroup<GroupValue, MatchType> | false;
  removeFromGroup?: (
    value: GroupValue | null,
    oldValue: ValueTypeOf<MatchType> | null
  ) => ValueTypeOf<MatchType> | null;
  view: UniComponent<GroupRenderProps<GroupValue | null, Data>>;
};
