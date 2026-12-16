import type { SeriesSource } from '@labre/affine/blocks/database';

/**
 * The P2 bench's fictitious source (PRD J, « Comportement attendu »): eight
 * articles, three common columns and two variable ones. Léa manages and
 * writes; Sam reads everything but article H and corrects nothing. Local
 * memory only: nothing leaves the page, nothing is stored.
 */

export type ReaderId = 'lea' | 'sam';

export const READERS: Record<
  ReaderId,
  { name: string; writes: boolean; hidden: readonly string[] }
> = {
  lea: { name: 'Léa', writes: true, hidden: [] },
  sam: { name: 'Sam', writes: false, hidden: ['h'] },
};

export const SOURCE_TITLE = 'Stock des articles';

export const PROPERTIES = [
  { id: 'name', name: 'Produit', type: 'text' },
  { id: 'ref', name: 'Réf.', type: 'text' },
  { id: 'price', name: 'Prix', type: 'number', unit: '€' },
  { id: 'stock', name: 'Stock', type: 'number', unit: 'pièces' },
  { id: 'comment', name: 'Commentaire', type: 'text' },
] as const;

export const TEMPORAL = ['stock', 'comment'];

/** Product, reference, price (€) and stock (pièces) on 1 December. */
const ARTICLES = JSON.parse(`[
  ["a", "A", "REF-A", 12, 40],
  ["b", "B", "REF-B", 4, 12],
  ["c", "C", "REF-C", 7, 25],
  ["d", "D", "REF-D", 3, 60],
  ["e", "E", "REF-E", 18, 9],
  ["f", "F", "REF-F", 22, 14],
  ["g", "G", "REF-G", 5, 31],
  ["h", "H", "REF-H", 9, 7]
]`) as readonly (readonly [string, string, string, number, number])[];

export function initialSource(): SeriesSource {
  return {
    id: 'stock',
    status: 'ready',
    properties: PROPERTIES.map(({ id, type, ...rest }) => ({
      id,
      type,
      ...('unit' in rest ? { unit: rest.unit } : {}),
    })),
    rows: ARTICLES.map(([rowId, name, ref, price, stock]) => ({
      rowId,
      values: { name, ref, price, stock, comment: null },
    })),
  };
}

/** The PRD J table: 1 December at midnight in Paris, then A and B on the 8th. */
export const SEED = JSON.parse(
  '{"dec1": "2026-12-01T00:00:00+01:00", "dec8": {"a": 35, "b": 0}}'
) as { dec1: string; dec8: Record<string, number> };

export const ZONE = 'Europe/Paris';
