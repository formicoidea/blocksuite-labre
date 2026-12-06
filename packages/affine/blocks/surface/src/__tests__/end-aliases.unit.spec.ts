import { Bound } from '@labre/global/gfx';
import type { GfxPrimitiveElementModel, RoleDefs } from '@labre/std/gfx';
import { describe, expect, it } from 'vitest';

import { endAliases } from '../extensions/end-aliases.js';
import {
  evaluateRules,
  verdictDirtyIds,
  type ValidationRule,
  type Violation,
} from '../extensions/validation.js';

/**
 * An arrow attached to a composite's GROUP touches the composite (#794).
 *
 * A framework artefact is often a node plus its texts in a native group — a
 * named BPMN event, a Wardley component and its label, a C4 component. The
 * connector tool binds whatever is under the pointer, so an arrow released on
 * the artefact the user sees is stored against the group. The `.bpmn` export
 * resolved that since #791; the rules engine and the reading read the raw end,
 * so an end event reached that way was reported unreached and the reading
 * named the group. This would have caught the rules half, framework-neutral:
 * the only input is the declared role `kind`, never a framework's name. The
 * reading half is held per framework (`group-ends.unit.spec.ts` in `gfx/bpmn`,
 * the C4 and Wardley reading specs).
 *
 * It also holds the incremental contract: grouping, a member joining a group
 * and ungrouping must leave the debounced pass agreeing with a full one, since
 * a change to a group re-points every arrow on it without touching the arrow.
 */

const ROLES: RoleDefs = {
  'test:frame': { id: 'test:frame', kind: 'node' },
  'test:event': { id: 'test:event', kind: 'node' },
  'test:task': { id: 'test:task', kind: 'node' },
  'test:label': { id: 'test:label', kind: 'text' },
  'test:flow': { id: 'test:flow', kind: 'edge' },
};

/** Geometry is no input here: degree and reading follow ends, not places. */
const BOX: [number, number, number, number] = [0, 0, 1, 1];
/** Enough bystanders for a one-id dirty set to stay under the crossover guard. */
const FILLER = 12;

function element(
  id: string,
  props: Record<string, unknown> = {}
): GfxPrimitiveElementModel {
  return {
    id,
    ...props,
    get elementBound() {
      return new Bound(...BOX);
    },
  } as unknown as GfxPrimitiveElementModel;
}

const node = (id: string, role = 'test:task') =>
  element(id, { role, text: id });
const label = (id: string, role = 'test:label') =>
  element(id, { role, text: 'Done' });
const group = (id: string, childIds: string[], role?: string) =>
  element(id, { childIds, ...(role ? { role } : {}) });
const flow = (id: string, source: string, target: string) =>
  element(id, {
    role: 'test:flow',
    source: { id: source },
    target: { id: target },
  });

describe('endAliases', () => {
  const resolved = (elements: GfxPrimitiveElementModel[]) =>
    Object.fromEntries(endAliases(elements, ROLES));

  it('maps a group holding exactly one node to that node', () => {
    expect(
      resolved([
        node('end', 'test:event'),
        label('l'),
        group('g', ['end', 'l']),
      ])
    ).toEqual({ g: 'end' });
  });

  it('leaves a group of texts alone: it names no node', () => {
    expect(
      resolved([label('l1'), label('l2'), group('g', ['l1', 'l2'])])
    ).toEqual({});
  });

  it('leaves a group of two nodes alone: it names neither', () => {
    expect(
      resolved([node('a'), node('b'), label('l'), group('g', ['a', 'b', 'l'])])
    ).toEqual({});
  });

  it('reads direct members only: an outer group holds a group, not a node', () => {
    expect(
      resolved([
        node('end', 'test:event'),
        label('l'),
        group('inner', ['end', 'l']),
        group('outer', ['inner']),
      ])
    ).toEqual({ inner: 'end' });
  });

  it('never aliases a container carrying a role of its own', () => {
    // A pool, a boundary: an arrow on it is about the container.
    expect(resolved([node('t'), group('pool', ['t'], 'test:frame')])).toEqual(
      {}
    );
  });

  it('counts a member outside the handed elements as absent', () => {
    expect(
      resolved([
        node('a'),
        group('g', ['a', 'gone', { not: 'an id' } as never]),
      ])
    ).toEqual({ g: 'a' });
  });

  it('ignores a role the vocabularies do not declare', () => {
    expect(
      resolved([
        node('a'),
        element('x', { role: 'other:thing' }),
        group('g', ['a', 'x']),
      ])
    ).toEqual({ g: 'a' });
  });
});

/** "Every end event is reached": in-degree at least one. */
const END_REACHED: ValidationRule = {
  id: 'test.end-reached',
  framework: 'test',
  family: 'edge-degree',
  severity: 'warning',
  appliesTo: 'test:event',
  roles: ROLES,
  messageKey: 'com.labre.test.end-reached',
  version: 1,
  degree: { edgeRole: 'test:flow', minIn: 1 },
};

const said = (violations: readonly Violation[]) =>
  violations
    .map(v => `${v.ruleId}|${[...v.elementIds].sort().join('+')}`)
    .sort();

/** A task flowing into a named end event, the arrow on the end's group. */
function board(extra: GfxPrimitiveElementModel[] = []) {
  return [
    node('task'),
    node('end', 'test:event'),
    label('end-label'),
    group('end-group', ['end', 'end-label']),
    flow('f', 'task', 'end-group'),
    ...Array.from({ length: FILLER }, (_, i) => node(`n${i}`)),
    ...extra,
  ];
}

describe('the engines read an arrow on a group as an arrow on its node', () => {
  it('counts the flow into the end event', () => {
    expect(said(evaluateRules([END_REACHED], board()))).toEqual([]);
  });

  it('still reports an end event whose group binds two nodes', () => {
    const elements = board().map(el =>
      el.id === 'end-group'
        ? group('end-group', ['end', 'end-label', 'n0'])
        : el
    );
    expect(said(evaluateRules([END_REACHED], elements))).toEqual([
      'test.end-reached|end',
    ]);
  });
});

/**
 * `verdictDirtyIds` runs on every editor for every membership change, remote
 * ones included: a quadratic dedupe made a 30,000-member group cost seconds per
 * update. Linear now; the bound is generous on purpose (best of three, so a
 * loaded runner does not flip it), the old cost was over an order above it.
 */
describe('verdictDirtyIds on a huge group', () => {
  it('lists every member it had and has, in linear time', () => {
    const MEMBERS = 30_000;
    const BUDGET_MS = 100;
    const before = Array.from({ length: MEMBERS }, (_, i) => `m${i}`);
    // Half stay, half leave, as many join: 1.5 × MEMBERS distinct ids.
    const after = [
      ...before.slice(MEMBERS / 2),
      ...Array.from({ length: MEMBERS / 2 }, (_, i) => `j${i}`),
    ];
    const payload = {
      id: 'huge-group',
      props: { childIds: after },
      oldValues: { childIds: before },
    };

    let ids: string[] = [];
    let best = Infinity;
    for (let sample = 0; sample < 3; sample++) {
      const start = performance.now();
      ids = verdictDirtyIds(payload);
      best = Math.min(best, performance.now() - start);
    }
    expect(ids.length).toBe(1 + MEMBERS + MEMBERS / 2);
    expect(new Set(ids).size).toBe(ids.length);
    expect(best).toBeLessThan(BUDGET_MS);
  });
});

describe('an incremental pass agrees with a full one across a group change', () => {
  /** The manager's path: `previous` is the full verdict on `before`. */
  function agree(
    before: GfxPrimitiveElementModel[],
    after: GfxPrimitiveElementModel[],
    dirty: string[]
  ) {
    const previous = evaluateRules([END_REACHED], before);
    const incremental = evaluateRules([END_REACHED], after, [], {
      dirty: new Set(dirty),
      previous,
    });
    expect(said(incremental)).toEqual(
      said(evaluateRules([END_REACHED], after))
    );
    return said(incremental);
  }

  /** What the manager schedules when `setChildIds` rewrites a group. */
  const membersChanged = (id: string, from: string[], to: string[]) =>
    verdictDirtyIds({
      id,
      props: { childIds: to },
      oldValues: { childIds: from },
    });

  it('the node leaving a group that survives is re-judged', () => {
    // The group keeps a label and a neutral shape, so it is not removed: the
    // arrow on it now touches nothing, and the end event is unreached. The
    // node is no longer a member, so only the payload's OLD members find it.
    const shape = element('shape');
    const before = [
      ...board().map(el =>
        el.id === 'end-group'
          ? group('end-group', ['end', 'end-label', 'shape'])
          : el
      ),
      shape,
    ];
    const after = before.map(el =>
      el.id === 'end-group' ? group('end-group', ['end-label', 'shape']) : el
    );
    const dirty = membersChanged(
      'end-group',
      ['end', 'end-label', 'shape'],
      ['end-label', 'shape']
    );
    expect(dirty).toContain('end');
    expect(agree(before, after, dirty)).toEqual(['test.end-reached|end']);

    // The gap the payload's old members close: the group id alone keeps a
    // stale "reached" verdict for the departed node.
    const groupOnly = evaluateRules([END_REACHED], after, [], {
      dirty: new Set(['end-group']),
      previous: evaluateRules([END_REACHED], before),
    });
    expect(said(groupOnly)).toEqual([]);
  });

  it('a node joining a group an arrow targets is re-judged', () => {
    const before = board().map(el =>
      el.id === 'end-group' ? group('end-group', ['end-label']) : el
    );
    const dirty = membersChanged(
      'end-group',
      ['end-label'],
      ['end-label', 'end']
    );
    expect(agree(before, board(), dirty)).toEqual([]);
  });

  it('a second node joining the group un-resolves the arrow', () => {
    const before = board();
    const after = before.map(el =>
      el.id === 'end-group'
        ? group('end-group', ['end', 'end-label', 'n0'])
        : el
    );
    expect(agree(before, after, ['end-group'])).toEqual([
      'test.end-reached|end',
    ]);
  });

  it('a node leaving the group re-resolves the arrow', () => {
    const before = board().map(el =>
      el.id === 'end-group'
        ? group('end-group', ['end', 'end-label', 'n0'])
        : el
    );
    expect(agree(before, board(), ['end-group'])).toEqual([]);
  });

  it('a member turning into a node un-resolves the arrow', () => {
    const before = board();
    const after = before.map(el =>
      el.id === 'end-label' ? label('end-label', 'test:task') : el
    );
    expect(agree(before, after, ['end-label'])).toEqual([
      'test.end-reached|end',
    ]);
  });

  it('grouping a node under an arrow already on a group resolves it', () => {
    // The arrow sits on an empty-handed group; the end event joins it.
    const before = board().map(el =>
      el.id === 'end-group' ? group('end-group', ['end-label']) : el
    );
    expect(agree(before, board(), ['end-group'])).toEqual([]);
  });

  it('ungrouping leaves no stale verdict behind', () => {
    const before = board();
    const after = before.filter(el => el.id !== 'end-group');
    expect(agree(before, after, ['end-group'])).toEqual([
      'test.end-reached|end',
    ]);
  });
});
