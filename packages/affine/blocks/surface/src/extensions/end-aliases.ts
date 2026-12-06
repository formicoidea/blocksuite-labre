import type { GfxPrimitiveElementModel, RoleDefs } from '@labre/std/gfx';

/**
 * A connector end that is not the artefact it stands for, keyed by its surface
 * id, mapped to the artefact: the native group binding ONE node to its
 * decorations (#794).
 */
export type EndAliases = ReadonlyMap<string, string>;

/** The answer every pass with no group on the board shares. */
const NO_ALIASES: EndAliases = new Map();

/**
 * Which groups a connector end may name in place of their node — built once per
 * pass, read by every engine that follows a relation (#794).
 *
 * A framework artefact on this canvas is often a COMPOSITE: a BPMN event and
 * its `bpmn:label` (R38), a Wardley component and its label, a C4 component and
 * its three texts, held together by a native group. One click selects the
 * group, and the connector tool binds whatever is under the pointer
 * (`connector-manager.ts`), so an arrow released over the artefact the user SEES
 * is attached to the group. The `.bpmn` export resolved that since #791; the
 * rules engine and the reading kept reading the raw end, so an end event
 * reached that way was "never reached" and the reading named the group.
 *
 * ## The condition, generic on purpose
 *
 * A group resolves to a member when EXACTLY ONE of its direct members carries a
 * role the vocabulary declares `kind: 'node'`. The declared kind is the only
 * fact needed: a label is `kind: 'text'`, so the composites above each hold one
 * node, whatever framework drew them. No framework name, no new declaration.
 *
 * - **zero or two nodes** — the group names neither, and the end stays what it
 *   was: a guess would draw a relation the author never stated;
 * - **a group carrying a role of its own** — a pool, a boundary, a fragment: it
 *   IS an end, and a message flow on a pool holding one task is about the pool;
 * - **a nested group** — direct members only, so an outer group holding a named
 *   node's group holds no node and stays unresolved, exactly like the export's
 *   reading of R38.
 *
 * ## Read defensively
 *
 * `childIds` came out of a `Y.Map`, so it is whatever a peer or an importer
 * wrote; members are resolved against `elements` and nothing else, which keeps
 * this pure (no surface walk, no throwing getter) and makes a member outside
 * the handed set count as absent. `roles` takes several vocabularies because a
 * pass of the rules engine runs every registered framework at once; role ids
 * are namespaced, so their union is unambiguous.
 *
 * O(elements) to index, plus O(members) per group.
 */
export function endAliases(
  elements: readonly GfxPrimitiveElementModel[],
  roles: RoleDefs | readonly RoleDefs[]
): EndAliases {
  const tables: readonly RoleDefs[] = Array.isArray(roles)
    ? roles
    : [roles as RoleDefs];
  const groups = elements.filter(el => rolelessGroupMembers(el) !== null);
  // The common board — no group at all — pays one filter and nothing else.
  if (groups.length === 0) return NO_ALIASES;

  const byId = new Map(elements.map(el => [el.id, el]));
  const isNode = (id: string): boolean => {
    const role: unknown = byId.get(id)?.role;
    return (
      typeof role === 'string' &&
      tables.some(
        table => Object.hasOwn(table, role) && table[role].kind === 'node'
      )
    );
  };

  const aliases = new Map<string, string>();
  groups.forEach(group => {
    const nodes = (rolelessGroupMembers(group) ?? []).filter(isNode);
    if (nodes.length === 1) aliases.set(group.id, nodes[0]);
  });
  return aliases.size > 0 ? aliases : NO_ALIASES;
}

/**
 * The direct member ids of a container with no role of its own — a native
 * group, a mindmap — or `null` for anything else. A roled container (a pool, a
 * boundary) is an end in its own right, and an empty one binds nothing.
 */
export function rolelessGroupMembers(
  el: GfxPrimitiveElementModel
): string[] | null {
  const ids: unknown = (el as { childIds?: unknown }).childIds;
  if (!Array.isArray(ids) || ids.length === 0) return null;
  const own: unknown = el.role;
  if (typeof own === 'string' && own !== '') return null;
  return ids.filter((id): id is string => typeof id === 'string');
}

/** The artefact an end stands for: its alias when it has one, itself otherwise. */
export function resolveEnd(
  aliases: EndAliases | undefined,
  id: string
): string {
  return aliases?.get(id) ?? id;
}
