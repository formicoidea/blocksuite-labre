/**
 * The P0 bench's fictitious source: 1 200 support tickets, two readers, and
 * the server the engine reads them from (rights and paging), as the PRD's
 * shared recette set describes it (PRD « Dashboard et page d'accueil », D).
 *
 * Nothing here aggregates. The rights check of `loadSourcePage` stands for
 * the host's row-level security, which hands a reader only what they may
 * read; filtering, grouping and counting belong to the P0 engine, reached
 * through `engine-adapter.ts` only.
 *
 * Built so the PRD numbers hold: tickets with index % 4 === 3 belong to
 * Finance, which Sam cannot read (1 200 → 900); index % 5 === 0 is open
 * (240 for Léa, 60 of them in Finance, so 180 for Sam). TCK-0001 is open,
 * in Support, readable by both: closing it gives 239 and 179.
 */

export type ReaderId = 'lea' | 'sam';

export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export type Ticket = {
  id: string;
  ref: string;
  title: string;
  status: TicketStatus;
  team: string;
  updatedAt: number;
  readers: readonly ReaderId[];
};

export const SOURCE_TITLE = 'Tickets support';
export const SOURCE_SIZE = 1200;
/** Rows per page the source serves; the view shows 50, on purpose a different size. */
export const SOURCE_PAGE_SIZE = 100;
export const VIEW_PAGE_SIZE = 50;
/** The common open ticket the bench closes. */
export const COMMON_OPEN_TICKET = 'TCK-0001';
/** The source page the bench refuses to serve: « page 7 ». */
export const MISSING_SOURCE_PAGE = 6;

/**
 * The PRD's numbers, written out, never derived from the rows, so a wrong
 * engine cannot agree with itself.
 */
const PRD = {
  lea: { readable: 1200, open: 240, openAfterClosing: 239 },
  sam: { readable: 900, open: 180, openAfterClosing: 179 },
} as const;

export const READERS: Record<ReaderId, { name: string; readable: number }> = {
  lea: { name: 'Léa', readable: PRD.lea.readable },
  sam: { name: 'Sam', readable: PRD.sam.readable },
};

const SUBJECTS = [
  'Export CSV',
  'Connexion SSO',
  'Facture de novembre',
  'Synchronisation mobile',
  'Recherche plein texte',
  'Import Trello',
  'Notifications e-mail',
  'Partage invité',
  'Tableau de stock',
  'Historique des versions',
  'Droits de lecture',
  'Lien public',
];
const PROBLEMS = [
  'incomplet',
  'en échec',
  'trop lent',
  'introuvable',
  'en double',
  'mal traduit',
  'bloqué',
];
const TEAMS = ['Support', 'Produit', 'Infra', 'Finance'];
const CLOSED_CYCLE: TicketStatus[] = ['in-progress', 'resolved', 'closed'];
const BASE_DATE = Date.parse('2026-12-14T17:00:00Z');
const HOUR = 3_600_000;
const HOURS_BETWEEN_TICKETS = 7;
/** One ticket in four is Finance's, which Sam cannot read. */
const FINANCE_EVERY = 4;
const FINANCE_OFFSET = 3;
/** One ticket in five is open. */
const OPEN_EVERY = 5;

function ticketAt(index: number): Ticket {
  const finance = index % FINANCE_EVERY === FINANCE_OFFSET;
  return {
    id: `t-${index}`,
    ref: `TCK-${String(index + 1).padStart(4, '0')}`,
    title: `${SUBJECTS[index % SUBJECTS.length]} ${PROBLEMS[index % PROBLEMS.length]}`,
    status:
      index % OPEN_EVERY === 0
        ? 'open'
        : CLOSED_CYCLE[index % CLOSED_CYCLE.length],
    team: TEAMS[index % TEAMS.length],
    updatedAt: BASE_DATE - index * HOURS_BETWEEN_TICKETS * HOUR,
    readers: finance ? ['lea'] : ['lea', 'sam'],
  };
}

const TICKETS: readonly Ticket[] = Array.from(
  { length: SOURCE_SIZE },
  (_, index) => ticketAt(index)
);

/** What the bench changes; a new object on every change, never mutated. */
export type BenchWorld = {
  closed: ReadonlySet<string>;
  missingPage: boolean;
  revoked: ReadonlySet<ReaderId>;
};

export const INITIAL_WORLD: BenchWorld = {
  closed: new Set(),
  missingPage: false,
  revoked: new Set(),
};

/** `forbidden` covers a revoked right and a deleted source alike: never tell them apart. */
export class SourceError extends Error {
  constructor(readonly code: 'forbidden' | 'page-missing') {
    super(code);
  }
}

export type SourcePage = {
  rows: readonly Ticket[];
  pageCount: number;
};

const LATENCY_MS = 40;

/**
 * The simulated server: one page of what `reader` may read, in source
 * order, after the bench's closures. Rejects with `SourceError`.
 */
export async function loadSourcePage(
  world: BenchWorld,
  reader: ReaderId,
  page: number
): Promise<SourcePage> {
  await new Promise(resolve => setTimeout(resolve, LATENCY_MS));
  if (world.revoked.has(reader)) throw new SourceError('forbidden');
  if (world.missingPage && page === MISSING_SOURCE_PAGE) {
    throw new SourceError('page-missing');
  }
  const readable = TICKETS.filter(ticket => ticket.readers.includes(reader));
  const start = page * SOURCE_PAGE_SIZE;
  return {
    rows: readable
      .slice(start, start + SOURCE_PAGE_SIZE)
      .map(ticket =>
        world.closed.has(ticket.ref) ? { ...ticket, status: 'closed' } : ticket
      ),
    pageCount: Math.ceil(readable.length / SOURCE_PAGE_SIZE),
  };
}

export type Expected =
  | { kind: 'value'; value: number }
  | { kind: 'incomplete' }
  | { kind: 'unavailable' };

/** The recette oracle, read from `PRD`. */
export function expectedCount(
  world: BenchWorld,
  reader: ReaderId,
  openOnly: boolean
): Expected {
  if (world.revoked.has(reader)) return { kind: 'unavailable' };
  if (world.missingPage) return { kind: 'incomplete' };
  const closed = world.closed.has(COMMON_OPEN_TICKET);
  const numbers = PRD[reader];
  if (!openOnly) return { kind: 'value', value: numbers.readable };
  return {
    kind: 'value',
    value: closed ? numbers.openAfterClosing : numbers.open,
  };
}
