import {
  type DataSource,
  propertyType,
  type SelectTag,
  t,
} from '@labre/affine-database-engine';
import { cssVarV2 } from '@toeverything/theme/v2';
import zod from 'zod';

import { DATABASE_TYPE_RELATION } from '../../translations.js';
import {
  readRelationLinks,
  type RelationPropertyData,
  relationHostOf,
  relationTargetOf,
  type RelationValue,
  setRelationLinks,
} from './host.js';

export const relationColumnType = propertyType('relation');

const pairSchema = zod.object({
  sourceId: zod.string(),
  propertyId: zod.string(),
});

// Every key optional and nothing written on load (ADR 0062): a new column
// stores `{}` until a gesture configures it.
export const relationPropertyDataSchema = zod.object({
  sourceId: zod.string().optional(),
  limit: zod.literal('one').optional(),
  reverseOf: pairSchema.optional(),
});

// Loose: a link's and a value's other keys (`elementId`, `blockId`, a key a
// newer host adds) survive a parse.
export const relationValueSchema = zod.looseObject({
  links: zod.array(zod.looseObject({ docId: zod.string() })),
});

/** A target row as a tag of the multi-tag filters and group-by (D7). */
const ROW_TAG_COLOR = cssVarV2('chip/label/grey');

/**
 * The target rows as tag options (id = `docId`, value = title), what the
 * filters and the group-by read from the jsonValue type. Without a host or
 * a target, no option: a filter then lists no page, it never throws.
 */
export function relationRowOptions(
  dataSource: DataSource | undefined,
  data: RelationPropertyData
): SelectTag[] {
  const host = relationHostOf(dataSource);
  const target = relationTargetOf(data);
  if (!host || !target) return [];
  const rows = host.rows$(target).value ?? [];
  return rows.map(row => ({
    id: row.id,
    value: row.title,
    color: ROW_TAG_COLOR,
  }));
}

/**
 * A linked page's title as text (copy, export, the filters' strings): the
 * host's title, the `docId` when the host does not know it.
 */
function linkTitle(dataSource: DataSource | undefined, docId: string) {
  return relationHostOf(dataSource)?.title$(docId).value ?? docId;
}

export const relationPropertyModelConfig = relationColumnType.modelConfig<
  RelationPropertyData,
  RelationValue | undefined,
  string[]
>({
  name: DATABASE_TYPE_RELATION[1],
  nameWording: DATABASE_TYPE_RELATION,
  // A key on the cell searches the picker; it never parses as titles.
  freeText: false,
  propertyData: {
    schema: relationPropertyDataSchema,
    default: () => ({}),
  },
  jsonValue: {
    schema: zod.array(zod.string()),
    isEmpty: ({ value }) => value.length === 0,
    type: ({ data, dataSource }) =>
      t.array.instance(t.tag.instance(relationRowOptions(dataSource, data))),
  },
  rawValue: {
    schema: relationValueSchema.optional(),
    default: () => undefined,
    toString: ({ value, dataSource }) =>
      readRelationLinks(value)
        .map(link => linkTitle(dataSource, link.docId))
        .join(', '),
    // A pasted list of titles or doc ids links those target rows; a token
    // the target does not have is dropped, never created. What cannot be
    // read yet (no host, no target, rows loading) or reads as nothing
    // hands the old value back: nothing is written. An empty text clears.
    fromString: ({ value, data, dataSource, oldValue }) => {
      const unchanged = { value: oldValue };
      const host = relationHostOf(dataSource);
      const target = relationTargetOf(data);
      if (!host || !target) return unchanged;
      const tokens = value
        .split(',')
        .map(token => token.trim())
        .filter(Boolean);
      if (tokens.length === 0) {
        return { value: setRelationLinks(oldValue, [], false) };
      }
      const rows = host.rows$(target).value;
      if (rows === undefined) return unchanged;
      // A linked page the reader cannot see (no row, no title) is still
      // pasted back by its id.
      const known = new Set([
        ...readRelationLinks(oldValue).map(link => link.docId),
        ...rows.map(row => row.id),
      ]);
      const ids = tokens.flatMap(token => {
        if (known.has(token)) return [token];
        const row = rows.find(option => option.title === token);
        return row ? [row.id] : [];
      });
      if (ids.length === 0) return unchanged;
      const limitOne = data.limit === 'one';
      return {
        value: setRelationLinks(
          oldValue,
          limitOne ? ids.slice(0, 1) : ids,
          limitOne
        ),
      };
    },
    toJson: ({ value }) => readRelationLinks(value).map(link => link.docId),
    // The group-by writes json (add, move, ungroup): merged into the old
    // value, so a link keeps its keys and "1 page" keeps one link.
    fromJson: ({ value, data, oldValue }) =>
      Array.isArray(value) && value.every(id => typeof id === 'string')
        ? setRelationLinks(oldValue, value, data.limit === 'one')
        : undefined,
  },
});
