import type { TypeInstance } from '../logical/type.js';
import { createUniComponentFromWebComponent } from '../utils/uni-component/uni-component.js';
import { BooleanGroupView } from './renderer/boolean-group.js';
import { DateGroupView } from './renderer/date-group.js';
import { NumberGroupView } from './renderer/number-group.js';
import { SelectGroupView } from './renderer/select-group.js';
import { StringGroupView } from './renderer/string-group.js';
import {
  dateGroupByRules,
  type GroupByRule,
  valueGroupByRules,
} from './rules.js';
import type { GroupByConfig } from './types.js';

export { ungroups } from './rules.js';

export const createGroupByConfig = <
  Data extends Record<string, unknown>,
  MatchType extends TypeInstance,
  GroupValue = unknown,
>(
  config: GroupByConfig<Data, MatchType, GroupValue>
): GroupByConfig => {
  return config as never as GroupByConfig;
};

const views: Record<string, GroupByConfig['view']> = {
  select: createUniComponentFromWebComponent(SelectGroupView),
  'multi-select': createUniComponentFromWebComponent(SelectGroupView),
  text: createUniComponentFromWebComponent(StringGroupView),
  number: createUniComponentFromWebComponent(NumberGroupView),
  boolean: createUniComponentFromWebComponent(BooleanGroupView),
};
const dateView = createUniComponentFromWebComponent(DateGroupView);

const withView = (rule: GroupByRule): GroupByConfig => ({
  ...rule,
  view: views[rule.name] ?? dateView,
});

/**
 * The grains a date property offers, in the order the picker shows them. The
 * first one is what `matcher.match` returns for a date property that has no
 * grain stored yet.
 */
export const dateGroupByConfigs = dateGroupByRules.map(withView);

export const groupByMatchers: GroupByConfig[] = [
  ...valueGroupByRules.map(withView),
  ...dateGroupByConfigs,
];
