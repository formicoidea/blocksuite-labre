import type { GroupBy, GroupProperty } from '../common/types.js';
import { conditionDay } from '../filter/condition-day.js';
import { dateGroupByRules } from './rules.js';

export const sortByManually = <T>(
  arr: T[],
  getId: (v: T) => string,
  ids: string[]
) => {
  const map = new Map(arr.map(v => [getId(v), v]));
  const result: T[] = [];
  for (const id of ids) {
    const value = map.get(id);
    if (value) {
      map.delete(id);
      result.push(value);
    }
  }
  result.push(...map.values());
  return result;
};

/**
 * A date group is stored under its author's midnight, the first of its day,
 * week, month or year: read as the reader's own, or a group hidden in Paris
 * shows in Montreal (ADR 0061, `conditionDay`).
 */
const readersKeys = (stored: readonly GroupProperty[]) =>
  stored.map(property => {
    const at = Number(property.key);
    return Number.isFinite(at)
      ? { ...property, key: `${conditionDay(at)}` }
      : property;
  });

/**
 * The group ops every grouped preset hands its `GroupTrait`, over the view's
 * stored `groupProperties` (the shape table and kanban have always stored:
 * `{ key, hide, manuallyCardSort }`). One copy for table, kanban, gallery and
 * list (ADR 0035 §8, B8), so a hidden group and a manual order read and write
 * the same way in every view.
 *
 * Every write lists the entry of every group key it is given, so a hidden
 * group keeps its `hide` and its card order through a reorder; nothing is
 * written when the value would not change.
 */
export const groupPropertiesOps = (
  // The rule in use, which may not be the one a stored name asks for.
  readRule: () => Pick<GroupBy, 'name'> | undefined,
  readStored: () => readonly GroupProperty[],
  write: (groupProperties: GroupProperty[]) => void
) => {
  // Read once per group: the keys are converted once per stored list.
  let from: readonly GroupProperty[] | undefined;
  let converted: readonly GroupProperty[] = [];
  const read = () => {
    const name = readRule()?.name;
    const stored = readStored();
    if (!dateGroupByRules.some(rule => rule.name === name)) return stored;
    if (stored !== from) {
      from = stored;
      converted = readersKeys(stored);
    }
    return converted;
  };
  const entries = () => new Map(read().map(v => [v.key, v]));
  const entry = (map: Map<string, GroupProperty>, key: string): GroupProperty =>
    map.get(key) ?? { key, hide: false, manuallyCardSort: [] };
  const groupHidden = (key: string) =>
    read().find(v => v.key === key)?.hide === true;
  return {
    storedGroups: read,
    sortGroup: (keys: string[]) =>
      sortByManually(
        keys,
        v => v,
        read().map(v => v.key)
      ),
    sortRow: <Row extends { rowId: string }>(key: string, rows: Row[]) =>
      sortByManually(
        rows,
        v => v.rowId,
        read().find(v => v.key === key)?.manuallyCardSort ?? []
      ),
    changeGroupSort: (keys: string[]) => {
      const map = entries();
      write(keys.map(key => entry(map, key)));
    },
    changeRowSort: (groupKeys: string[], groupKey: string, keys: string[]) => {
      const map = entries();
      write(
        groupKeys.map(key =>
          key === groupKey
            ? { ...entry(map, key), manuallyCardSort: keys }
            : entry(map, key)
        )
      );
    },
    groupHidden,
    groupHideSet: (groupKeys: string[], groupKey: string, hide: boolean) => {
      if (groupHidden(groupKey) === hide) return;
      const map = entries();
      write(
        groupKeys.map(key =>
          key === groupKey ? { ...entry(map, key), hide } : entry(map, key)
        )
      );
    },
  };
};
