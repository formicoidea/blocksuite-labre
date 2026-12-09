import { describe, expect, it } from 'vitest';

import { BPMN_NS, exportBpmnXmlWithWarnings } from '../export';
import { importBpmnXml } from '../import';
import { BPMN_ROLE } from '../roles';
import { boardFromProps } from './board-stub';

/**
 * A message flow that ends on a POOL survives the `.bpmn` round trip (#829).
 *
 * BPMN 2.0 lets a message flow attach to a participant (§10.6, `tMessageFlow`
 * `sourceRef` / `targetRef` are `InteractionNode`s, which a participant is):
 * that is how a black-box pool — a partner whose process nobody models — is
 * drawn talking to a task. The importer always read such a flow as a connector
 * to the pool (`import.ts` maps a participant as a legal message-flow end), but
 * the exporter only resolved flow NODES, so it counted the flow as unwritable
 * and the `<collaboration>` it wrote no longer said what the file had said.
 *
 * Both directions are asserted, task → pool and pool → task, through the real
 * reader and the real writer, and the file read back a second time: a flow that
 * is written with a reference nothing declares would be dropped there.
 *
 * No `bpmn-moddle` here (the library carries no XSD dependency, see
 * `export.unit.spec.ts`): validity is answered structurally — well-formed, and
 * every `sourceRef`, `targetRef` and `bpmnElement` names an id the document
 * declares.
 */

const SOURCE = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
    xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
    xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
    xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="D" targetNamespace="urn:t">
  <bpmn:collaboration id="Collab">
    <bpmn:participant id="Shop" name="Shop" processRef="ShopProcess" />
    <bpmn:participant id="Bank" name="Bank" />
    <bpmn:messageFlow id="Pay" name="Payment" sourceRef="Charge" targetRef="Bank" />
    <bpmn:messageFlow id="Ack" name="Receipt" sourceRef="Bank" targetRef="Charge" />
  </bpmn:collaboration>
  <bpmn:process id="ShopProcess">
    <bpmn:task id="Charge" name="Charge card" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Dia">
    <bpmndi:BPMNPlane id="Plane" bpmnElement="Collab">
      <bpmndi:BPMNShape id="Shop_di" bpmnElement="Shop" isHorizontal="true">
        <dc:Bounds x="100" y="80" width="600" height="200" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Charge_di" bpmnElement="Charge">
        <dc:Bounds x="300" y="140" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Bank_di" bpmnElement="Bank" isHorizontal="true">
        <dc:Bounds x="100" y="400" width="600" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Pay_di" bpmnElement="Pay">
        <di:waypoint x="330" y="220" />
        <di:waypoint x="330" y="400" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Ack_di" bpmnElement="Ack">
        <di:waypoint x="370" y="400" />
        <di:waypoint x="370" y="220" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

/** The Bank pool's box in {@link SOURCE}, and where each flow touches its top. */
const BANK = { x: 100, w: 600 };
const PAYMENT_X = 330;
const RECEIPT_X = 370;
/** Decimal places an anchor keeps through the round trip. */
const ANCHOR_DIGITS = 6;

/** Both flows of {@link SOURCE}: one each way. */
const FLOWS_EACH_WAY = 2;

function parse(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  expect(doc.querySelector('parsererror'), 'XML is not well-formed').toBeNull();
  return doc;
}

/** The element and everything under it, in document order. */
const descendants = (element: Element): Element[] => [
  element,
  ...Array.from(element.children).flatMap(descendants),
];

/** By namespace and local name: happy-dom has no `getElementsByTagNameNS` for XML. */
const all = (doc: Document, ns: string, local: string) =>
  descendants(doc.documentElement).filter(
    element => element.namespaceURI === ns && element.localName === local
  );

/** `[sourceRef, targetRef]` of every message flow, by name. */
const messageFlows = (doc: Document) =>
  Object.fromEntries(
    all(doc, BPMN_NS.model, 'messageFlow').map(flow => [
      flow.getAttribute('name'),
      [flow.getAttribute('sourceRef'), flow.getAttribute('targetRef')],
    ])
  );

const idNamed = (doc: Document, local: string, name: string) =>
  all(doc, BPMN_NS.model, local)
    .find(element => element.getAttribute('name') === name)
    ?.getAttribute('id');

/** Every reference names an id the document declares. */
function expectReferencesResolve(doc: Document) {
  const ids = new Set(
    descendants(doc.documentElement).map(element => element.getAttribute('id'))
  );
  const references = [
    ...all(doc, BPMN_NS.model, 'messageFlow').flatMap(flow => [
      flow.getAttribute('sourceRef'),
      flow.getAttribute('targetRef'),
    ]),
    ...[
      ...all(doc, BPMN_NS.bpmndi, 'BPMNShape'),
      ...all(doc, BPMN_NS.bpmndi, 'BPMNEdge'),
    ].map(shape => shape.getAttribute('bpmnElement')),
  ];
  expect(references.filter(reference => !ids.has(reference))).toEqual([]);
}

describe('a message flow that ends on a pool (#829)', () => {
  const imported = importBpmnXml(SOURCE);
  const outcome = exportBpmnXmlWithWarnings(boardFromProps(imported.elements));
  const doc = parse(outcome.text);

  it('is read as a connector to the pool, both ways', () => {
    const flows = imported.elements.filter(
      element => element.role === BPMN_ROLE.messageFlow
    );
    expect(flows).toHaveLength(FLOWS_EACH_WAY);
  });

  it('is written back with the participant as its end, both ways', () => {
    const shop = idNamed(doc, 'task', 'Charge card');
    const bank = idNamed(doc, 'participant', 'Bank');
    expect(bank).toBeTruthy();
    expect(messageFlows(doc)).toEqual({
      Payment: [shop, bank],
      Receipt: [bank, shop],
    });
    // Nothing was counted as lost on the way.
    expect(outcome.warnings).toEqual([]);
  });

  it('keeps its drawing: one BPMNEdge per flow', () => {
    const flowIds = all(doc, BPMN_NS.model, 'messageFlow').map(flow =>
      flow.getAttribute('id')
    );
    const edges = all(doc, BPMN_NS.bpmndi, 'BPMNEdge').map(edge =>
      edge.getAttribute('bpmnElement')
    );
    expect(flowIds.filter(id => !edges.includes(id))).toEqual([]);
  });

  it('names only ids the document declares', () => {
    expectReferencesResolve(doc);
  });

  it('survives a second read and a second write', () => {
    const again = importBpmnXml(outcome.text);
    expect(
      again.elements.filter(element => element.role === BPMN_ROLE.messageFlow)
    ).toHaveLength(FLOWS_EACH_WAY);
    const second = parse(
      exportBpmnXmlWithWarnings(boardFromProps(again.elements)).text
    );
    expect(messageFlows(second)).toEqual(messageFlows(doc));
    expectReferencesResolve(second);
  });

  it('keeps where it meets the pool through an unrendered export', () => {
    // The import pins a pool end at the file's OFFSET along the side (#777),
    // and the stub board is never rendered, so the export writes its end
    // waypoint from that anchor. Compared against the anchor's own surface id
    // — the pool's — a participant end that read `model.id` would throw here.
    const pinned = (elements: typeof imported.elements, name: string) => {
      const flow = elements.find(
        element =>
          element.role === BPMN_ROLE.messageFlow && element.text === name
      )!;
      const ends = flow as unknown as Record<string, { position?: number[] }>;
      return [ends.source.position, ends.target.position];
    };
    // Payment lands on Bank's TOP side, Receipt leaves it: each at its offset.
    expect(pinned(imported.elements, 'Payment')[1]).toEqual([
      (PAYMENT_X - BANK.x) / BANK.w,
      0,
    ]);
    expect(pinned(imported.elements, 'Receipt')[0]).toEqual([
      (RECEIPT_X - BANK.x) / BANK.w,
      0,
    ]);

    const again = importBpmnXml(outcome.text).elements;
    const close = (left: unknown, right: unknown) =>
      (left as number[][]).forEach((anchor, end) =>
        anchor.forEach((value, axis) =>
          expect(value).toBeCloseTo(
            (right as number[][])[end][axis],
            ANCHOR_DIGITS
          )
        )
      );
    close(pinned(again, 'Payment'), pinned(imported.elements, 'Payment'));
    close(pinned(again, 'Receipt'), pinned(imported.elements, 'Receipt'));
  });
});
