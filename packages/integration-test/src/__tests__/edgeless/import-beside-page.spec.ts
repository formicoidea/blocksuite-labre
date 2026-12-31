import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import {
  importInterchangeFile,
  type InterchangeImportCapability,
  selectionPaneCommands,
} from '@labre/affine/blocks/surface';
import {
  ConnectorElementModel,
  type NoteBlockModel,
  NoteDisplayMode,
} from '@labre/affine/model';
import { BPMN_XML_IMPORT } from '@labre/affine-gfx-bpmn';
import { UML_PLANTUML_IMPORT, UML_XMI_IMPORT } from '@labre/affine-gfx-uml';
import { getCommonBound } from '@labre/global/gfx';
import { runCommand } from '@labre/std';
import { DEFAULT_LAYER_ID } from '@labre/std/gfx';
import { beforeEach, describe, expect, test } from 'vitest';

import PLANTUML from '../../../../affine/gfx/uml/src/__tests__/corpus/labre-phase1-export.puml?raw';
import XMI from '../../../../affine/gfx/uml/src/__tests__/corpus/labre-phase1-export.xmi?raw';
import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **An imported board lands beside the page, in one undo step.**
 *
 * What it would have caught: the pipeline measured the canvas ELEMENTS only, so
 * a diagram imported on a page that held nothing but its note, which is every
 * new page, was drawn on top of the note. And a named flow's label box is
 * written a microtask after the import closed its step: the first Ctrl+Z
 * seemed to do nothing.
 */
const NODES = ['Start_1', 'Task_1'];

const bpmn = (flowName?: string) => `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
  id="Definitions_1" targetNamespace="http://example.com">
  <bpmn:process id="Process_1">
    <bpmn:startEvent id="Start_1" />
    <bpmn:task id="Task_1" name="Check" />
    <bpmn:sequenceFlow id="Flow_1" ${flowName ? `name="${flowName}"` : ''}
      sourceRef="Start_1" targetRef="Task_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_1">
    <bpmndi:BPMNPlane id="Plane_1" bpmnElement="Process_1">
      ${NODES.map(
        (id, i) => `<bpmndi:BPMNShape id="${id}_di" bpmnElement="${id}">
        <dc:Bounds x="${i * 200}" y="0" width="100" height="80" />
      </bpmndi:BPMNShape>`
      ).join('\n')}
      <bpmndi:BPMNEdge id="Flow_1_di" bpmnElement="Flow_1">
        <di:waypoint x="100" y="40" /><di:waypoint x="200" y="40" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

const FORMATS: [string, InterchangeImportCapability, string][] = [
  ['BPMN, unnamed flow', BPMN_XML_IMPORT, bpmn()],
  ['BPMN, named flow', BPMN_XML_IMPORT, bpmn('approved')],
  ['PlantUML', UML_PLANTUML_IMPORT, PLANTUML],
  ['XMI', UML_XMI_IMPORT, XMI],
];

describe('an imported board', () => {
  let edgeless!: EdgelessRootBlockComponent;

  const surface = () => edgeless.gfx.surface!;
  const drawn = () =>
    getCommonBound(
      surface()
        .elementModels.filter(each => !(each instanceof ConnectorElementModel))
        .map(each => each.elementBound)
    )!;

  async function run(capability: InterchangeImportCapability, text: string) {
    await importInterchangeFile(
      edgeless.std,
      capability,
      new File([text], 'board')
    );
    await wait(100);
  }

  function addPageNote(displayMode: NoteDisplayMode) {
    const id = doc.addBlock(
      'affine:note',
      { xywh: '[-100,-50,800,400]', displayMode },
      doc.root!.id
    );
    doc.addBlock('affine:paragraph', {}, id);
    return doc.getModelById(id) as NoteBlockModel;
  }

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  test.each(FORMATS)(
    '%s: beside the page note, one undo, one redo',
    async (_, capability, text) => {
      const note = addPageNote(NoteDisplayMode.DocAndEdgeless);
      await wait(100);
      doc.resetHistory();
      const page = note.elementBound;

      await run(capability, text);
      const count = surface().elementModels.length;
      expect(count).toBeGreaterThan(0);
      expect(drawn().x).toBeCloseTo(page.x + page.w + 200, 0);
      expect(drawn().y).toBeCloseTo(page.y, 0);

      doc.undo();
      expect(surface().elementModels).toHaveLength(0);
      expect(doc.canUndo, 'one step').toBe(false);
      doc.redo();
      await wait(50);
      expect(surface().elementModels).toHaveLength(count);
      expect(doc.canRedo).toBe(false);
    }
  );

  test('a note the canvas does not show takes no room', async () => {
    addPageNote(NoteDisplayMode.DocOnly);
    await wait(50);
    await run(BPMN_XML_IMPORT, bpmn());
    expect(drawn().x, "the file's own place").toBeLessThan(100);
  });

  test.each([
    ['a note', (id: string) => ({ ids: [id] })],
    ['the layer of a note', () => ({ layerIds: [DEFAULT_LAYER_ID] })],
  ])('%s hidden for everyone takes no room', async (_, target) => {
    const { id } = addPageNote(NoteDisplayMode.DocAndEdgeless);
    await wait(50);
    const hide = selectionPaneCommands.find(
      command => command.id === 'canvas.visibility.hideForEveryone'
    )!;
    runCommand(
      edgeless.std,
      hide,
      { surface: 'contextual-toolbar', source: 'toolbar:general' },
      target(id)
    );
    await wait(50);
    await run(BPMN_XML_IMPORT, bpmn());
    expect(drawn().x, "the file's own place").toBeLessThan(100);
  });

  test('a second import still lands beside the first', async () => {
    await run(BPMN_XML_IMPORT, bpmn('one'));
    const first = drawn();
    await run(BPMN_XML_IMPORT, bpmn('two'));
    expect(drawn().w).toBeCloseTo(first.w * 2 + 200, 0);
  });
});
