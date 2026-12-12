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
  type RelationValue,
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
  if (!host || !data.sourceId) return [];
  const rows = host.rows$(data.sourceId).value ?? [];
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
    // A pasted list of titles links the target rows of those titles; a
    // title the target does not have is dropped, never created.
    fromString: ({ value, data, dataSource }) => {
      const rows = relationRowOptions(dataSource, data);
      const titles = value
        .split(',')
        .map(title => title.trim())
        .filter(Boolean);
      const ids = titles.flatMap(title => {
        const row = rows.find(option => option.value === title);
        return row ? [row.id] : [];
      });
      const unique = [...new Set(ids)];
      const links = (data.limit === 'one' ? unique.slice(0, 1) : unique).map(
        docId => ({ docId })
      );
      return { value: { links } };
    },
    toJson: ({ value }) => readRelationLinks(value).map(link => link.docId),
    fromJson: ({ value }) =>
      Array.isArray(value) && value.every(id => typeof id === 'string')
        ? { links: value.map(docId => ({ docId })) }
        : undefined,
  },
});
