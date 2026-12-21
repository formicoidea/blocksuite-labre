import { z } from 'zod';

const key = z.string().min(1);
const properties = z
  .array(
    z.strictObject({
      key,
      type: z.enum([
        'title',
        'text',
        'link',
        'number',
        'checkbox',
        'date',
        'select',
        'multi-select',
      ]),
    })
  )
  .min(1);

const manifest = z.strictObject({
  version: z.literal(1),
  slots: z
    .array(
      z.discriminatedUnion('kind', [
        z.strictObject({ key, kind: z.literal('viewer') }),
        z.strictObject({
          key,
          kind: z.literal('read'),
          from: z.enum(['source', 'view']),
          properties,
        }),
        z.strictObject({
          key,
          kind: z.literal('write'),
          operations: z
            .array(z.enum(['add', 'updateOwn']))
            .min(1)
            .max(2),
          properties,
        }),
      ])
    )
    .min(1),
});

const miniApp = z.strictObject({
  version: z.literal(1),
  importId: key,
  title: z.string(),
  html: z.string(),
  manifest: manifest.nullable(),
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  bindings: z.array(
    z.strictObject({
      slot: key,
      sourceId: key,
      viewId: key.optional(),
      properties: z.record(key, key),
    })
  ),
});

export type MiniAppManifest = z.infer<typeof manifest>;
export type MiniAppImport = z.infer<typeof miniApp>;

// Only a shape check at the view boundary. Never parse on load or use this
// as authority for the HTML, fingerprint or bindings (ADR 0048).
export function parseMiniAppImport(value: unknown): MiniAppImport | undefined {
  const result = miniApp.safeParse(value);
  return result.success ? result.data : undefined;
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
