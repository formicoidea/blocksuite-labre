import {
  endAliases,
  evaluateRules,
  readElement,
} from '@labre/affine-block-surface';
import { Bound } from '@labre/global/gfx';
import type { GfxPrimitiveElementModel } from '@labre/std/gfx';
import { describe, expect, it } from 'vitest';

import { BPMN_XML_EXPORT, bpmnBoardFrom } from '../interchange';
import { BPMN_PROFILES } from '../profiles';
import { BPMN_READING } from '../reading';
import { BPMN_ROLE, BPMN_ROLES } from '../roles';
import { BPMN_RULES } from '../rules';
import { fakeConnector, fakeLabelledNode, fakeNode } from './board-stub';

/**
 * The export, the rules and the reading name the SAME end for an arrow on a
 * named node's group (#794).
 *
 * #791 taught the `.bpmn` export that a flow attached to the native group of
 * a named event (the symbol, its `bpmn:label`, the group, R38) is the event's
 * flow; the rules engine and the reading kept the raw end, so one board was a
 * reached end event in the file and an unreached one on the canvas, and the
 * panel listed the group. All three now resolve through `endAliases`; this
 * holds them together on the board of the issue, so a fourth reader or a
 * narrower BPMN condition cannot drift from the other two unseen.
 */

/**
 * The engines read a board the way the corpus stubs it — plain objects, own
 * props — and the prototype-grafted stubs the export needs answer some of
 * their reads through a `Y.Map` they do not have. Same ids, same props.
 */
const plain = (elements: readonly GfxPrimitiveElementModel[]) =>
  elements.map(
    el =>
      ({
        ...el,
        // A connector stub carries no box; a relation is judged on its ends.
        elementBound: Object.hasOwn(el, 'elementBound')
          ? el.elementBound
          : new Bound(0, 0, 1, 1),
      }) as unknown as GfxPrimitiveElementModel
  );

function namedEndBoard(): readonly GfxPrimitiveElementModel[] {
  return [
    fakeNode('start', 'startEvent', [80, 130, 40, 40], 'Go'),
    fakeNode('task', 'task', [250, 120, 100, 60], 'Work'),
    ...fakeLabelledNode('end', 'endEvent', [480, 130, 40, 40], 'Done'),
    fakeConnector('f1', BPMN_ROLE.sequenceFlow, {
      source: 'start',
      target: 'task',
    }),
    // What the connector tool writes when released over the grouped event.
    fakeConnector('f2', BPMN_ROLE.sequenceFlow, {
      source: 'task',
      target: 'end-group',
    }),
  ] as unknown as readonly GfxPrimitiveElementModel[];
}

describe('an arrow on a named node group, read three ways (#794)', () => {
  it('resolves the group to its node, with the same map everywhere', () => {
    const elements = namedEndBoard();
    const shared = endAliases(elements, BPMN_ROLES);
    expect(Object.fromEntries(shared)).toEqual({ 'end-group': 'end' });
    expect(
      Object.fromEntries(bpmnBoardFrom(elements).endAliases ?? [])
    ).toEqual(Object.fromEntries(shared));
  });

  it('writes the flow into the end event', () => {
    const exported = BPMN_XML_EXPORT.run(namedEndBoard(), {});
    const flows = exported.text.match(/<bpmn:sequenceFlow\b[^>]*>/g) ?? [];
    expect(flows.find(flow => flow.includes('sourceRef="task"'))).toContain(
      'targetRef="end"'
    );
    expect(exported.warnings).toBeUndefined();
  });

  it('judges the end event reached', () => {
    const said = evaluateRules(
      BPMN_RULES,
      plain(namedEndBoard()),
      BPMN_PROFILES
    ).map(v => [v.ruleId, ...v.elementIds].join(' '));
    expect(said).not.toContain('bpmn.end-event-must-be-reached end');
    expect(said.join(' ')).not.toContain('end-group');
  });

  it('reads the end event, not its group, as what follows the task', () => {
    const elements = plain(namedEndBoard());
    const task = elements.find(el => el.id === 'task')!;
    const reading = readElement(task, elements, BPMN_READING)!;
    expect(reading.relations.map(r => r.otherId)).toEqual(['start', 'end']);
  });
});
