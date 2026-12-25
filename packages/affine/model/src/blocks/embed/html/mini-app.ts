import { z } from 'zod';

// The host defines the v1 contract. These types describe what it writes,
// not what an editor can trust when reading an existing document (ADR 0048).
type MiniAppProperty = {
  key: string;
  type:
    | 'title'
    | 'text'
    | 'number'
    | 'checkbox'
    | 'date'
    | 'select'
    | 'multi-select'
    | 'link'
    | 'relation';
};

export type MiniAppManifest = {
  version: 1;
  slots: Array<
    | { key: string; kind: 'viewer' }
    | {
        key: string;
        kind: 'read';
        from: 'source' | 'view';
        properties: MiniAppProperty[];
      }
    | {
        key: string;
        kind: 'write';
        operations: ('add' | 'updateOwn' | 'removeOwn')[];
        properties: MiniAppProperty[];
      }
  >;
};

export type MiniAppImport = {
  version: 1;
  importId: string;
  title: string;
  html: string;
  manifest: MiniAppManifest | null;
  fingerprint: string;
  bindings: Array<{
    slot: string;
    baseId: string;
    sourceId: string;
    viewId?: string;
    properties: Record<string, string>;
  }>;
};

const id = z.string().min(1);
const importShape = z.object({
  version: z.literal(1),
  importId: id,
  title: z.string(),
  html: z.string(),
  manifest: z.object({}).nullable(),
  fingerprint: id,
  bindings: z.array(z.object({ slot: id, sourceId: id })),
});

// Detach Yjs proxies and keep the original JSON. Zod's parsed output would
// discard fields that only the host understands.
export function parseMiniAppImport(value: unknown): MiniAppImport | undefined {
  if (!importShape.safeParse(value).success) return;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return undefined;
  }
}

export function miniAppTitle(value: unknown): string | undefined {
  if (
    value &&
    typeof value === 'object' &&
    'title' in value &&
    typeof value.title === 'string'
  ) {
    return value.title.trim() || undefined;
  }
  return undefined;
}

// Store props can be Yjs proxies. Copy their JSON, including fields a newer
// writer added, without parsing them through the current version's schema.
export function copyMiniApp<T>(value: T): T {
  if (!value || typeof value !== 'object') return value;
  const copy = JSON.parse(JSON.stringify(value));
  if (typeof copy.importId === 'string') copy.importId = crypto.randomUUID();
  return copy;
}
