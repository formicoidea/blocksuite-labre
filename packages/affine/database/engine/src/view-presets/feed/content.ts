import { createIdentifier } from '@labre/global/di';
import type { ExtensionType } from '@labre/store';

/**
 * What the feed view draws under a row's title (Dashboard V3, lot E): the
 * first readable lines of the row's page, its author and its date. The
 * library holds none of it: the host reads the page under the reader's
 * rights and answers per row. Nothing here is stored, in the view or
 * anywhere else; a card asks again each time it is drawn anew.
 */

/** One readable block of a row's page, its text only. */
export interface FeedBodyBlock {
  text: string;
  /** How it reads. Absent, or a kind this build does not know: a paragraph. */
  kind?: 'heading' | 'list' | 'quote' | 'code';
}

export interface FeedRowContent {
  /** In reading order. Empty: the page has no body, the card keeps its title. */
  blocks: readonly FeedBodyBlock[];
  /** The author's display name, as the host shows people. */
  author?: string;
  /** The date the host shows for the page, in milliseconds since the epoch. */
  date?: number;
}

export interface FeedRowContentRequest {
  rowId: string;
  /** Aborted when the card is no longer drawn: the host may stop loading. */
  signal: AbortSignal;
  /** Optional live answers from an already open page, including empty bodies.
   * Publish null on loss of access. Stop publishing when the card is aborted.
   * An update supersedes even an initial answer that has not settled yet. */
  onChange?: (content: FeedRowContent | null) => void;
}

/**
 * The host's reader. `null` when the reader cannot read the page, whatever
 * the reason (no right, deleted, not loaded in time): the card then draws its
 * title alone, and says nothing that would tell a refusal from an empty page
 * (PRD A4). A rejection reads as `null`.
 */
export type FeedRowContentReader = (
  request: FeedRowContentRequest
) => Promise<FeedRowContent | null>;

/**
 * The seam. The host registers it in the editor with
 * {@link FeedRowContentExtension}; the block that hosts the views copies it
 * onto its data source (`dataSource.serviceSet(FeedRowContentProvider, …)`),
 * where the feed reads it. Absent: every card draws its title, its
 * properties and its actions, no excerpt, no author, no date.
 */
export const FeedRowContentProvider = createIdentifier<FeedRowContentReader>(
  'data-view-feed-row-content'
);

export function FeedRowContentExtension(
  reader: FeedRowContentReader
): ExtensionType {
  return {
    setup: di => {
      di.override(FeedRowContentProvider, () => reader);
    },
  };
}

/** The structural shape of a block model the walk reads. */
export interface FeedSourceBlock {
  flavour: string;
  props?: { type?: unknown };
  text?: { toString(): string } | null;
  children: readonly FeedSourceBlock[];
}

/**
 * Upper bound on the blocks a body carries: a card unfolds the first pages
 * of reading, never a whole handbook.
 */
export const FEED_BODY_MAX_BLOCKS = 200;

const PARAGRAPH_KINDS: Record<string, FeedBodyBlock['kind']> = Object.assign(
  Object.create(null) as Record<string, FeedBodyBlock['kind']>,
  {
    quote: 'quote',
    h1: 'heading',
    h2: 'heading',
    h3: 'heading',
    h4: 'heading',
    h5: 'heading',
    h6: 'heading',
  }
);

const KIND_BY_FLAVOUR: Record<
  string,
  (type: unknown) => FeedBodyBlock['kind']
> = Object.assign(
  Object.create(null) as Record<
    string,
    (type: unknown) => FeedBodyBlock['kind']
  >,
  {
    'affine:list': () => 'list',
    'affine:code': () => 'code',
    'affine:paragraph': (type: unknown) =>
      typeof type === 'string' ? PARAGRAPH_KINDS[type] : undefined,
  }
);

const kindOf = (block: FeedSourceBlock): FeedBodyBlock['kind'] =>
  KIND_BY_FLAVOUR[block.flavour]?.(block.props?.type);

/**
 * A page's readable body from its blocks, for a host's reader: the text of
 * every block that has one, depth first, in reading order, empty lines
 * dropped. Pass the page's root (`store.root`): its own text (the title) is
 * skipped, the card draws the title from the row. Images, embeds, databases
 * and canvas-only blocks carry no text and are left out.
 *
 * ponytail: text only, no inline marks, links or images; upgrade to a
 * richer block shape when a recette asks for formatting in the excerpt.
 */
export function feedBodyFromBlocks(root: FeedSourceBlock): FeedBodyBlock[] {
  const blocks: FeedBodyBlock[] = [];
  const walk = (block: FeedSourceBlock) => {
    block.children.forEach(child => {
      if (blocks.length >= FEED_BODY_MAX_BLOCKS) return;
      // Canvas-only content is not part of the page's reading.
      if (child.flavour === 'affine:surface') return;
      const text = child.text?.toString().trim();
      if (text) {
        const kind = kindOf(child);
        blocks.push(kind ? { text, kind } : { text });
      }
      walk(child);
    });
  };
  walk(root);
  return blocks;
}
