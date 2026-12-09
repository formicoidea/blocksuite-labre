import { BPMN_CENTRE_ANCHORED, type BpmnNodeKind } from '@labre/affine-model';
import { describe, expect, it } from 'vitest';

import { exportBpmnXml } from '../export';
import { BPMN_CENTRE_ONLY_KINDS, importBpmnXml } from '../import';
import { boardFromProps } from './board-stub';

/**
 * Why this spec exists (issue #777): the `.bpmn` reader pinned every flow end
 * at the centre, `[0.5, 0.5]`, and dropped the edge's waypoints. Losing the
 * BENDS is a documented loss (the loss table, `inventedRouting`), but the SIDE a
 * flow leaves its source by and enters its target by is the main part of a BPMN
 * layout, and it survives re-routing: a flow that leaves a gateway by its top
 * vertex came out leaving it by a diagonal edge, wherever the router put it.
 *
 * The first and the last waypoint say the side. A flow object's side is snapped
 * to the midpoint of its bounds' side — on a gateway's diamond that IS the
 * vertex, on an event's circle the cardinal point (`anchors.unit.spec.ts`) — so
 * the connector's own tangent table (`getConnectableRelativePosition`) applies.
 * A waypoint well inside the shape (Signavio writes the centre) says no side,
 * and keeps the centre. A pool's side keeps the file's offset along it: a pool
 * is wide, and two message flows land on one side at different places.
 */

const FLOW_SIDES = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
    xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
    xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
    xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="D" targetNamespace="urn:t">
  <bpmn:collaboration id="C">
    <bpmn:participant id="P1" name="Shop" processRef="Proc" />
    <bpmn:participant id="P2" name="Customer" />
    <bpmn:messageFlow id="M" sourceRef="A" targetRef="P2" />
  </bpmn:collaboration>
  <bpmn:process id="Proc">
    <bpmn:startEvent id="S" />
    <bpmn:exclusiveGateway id="G" />
    <bpmn:task id="A" name="Up" />
    <bpmn:task id="B" name="Down" />
    <bpmn:sequenceFlow id="F_SG" sourceRef="S" targetRef="G" />
    <bpmn:sequenceFlow id="F_GA" sourceRef="G" targetRef="A" />
    <bpmn:sequenceFlow id="F_GB" sourceRef="G" targetRef="B" />
    <bpmn:sequenceFlow id="F_AB" sourceRef="A" targetRef="B" />
    <bpmn:sequenceFlow id="F_BA" sourceRef="B" targetRef="A" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Dia"><bpmndi:BPMNPlane id="Pl" bpmnElement="C">
    <bpmndi:BPMNShape id="Sh_P1" bpmnElement="P1" isHorizontal="true"><dc:Bounds x="100" y="50" width="700" height="300" /></bpmndi:BPMNShape>
    <bpmndi:BPMNShape id="Sh_P2" bpmnElement="P2" isHorizontal="true"><dc:Bounds x="100" y="400" width="700" height="150" /></bpmndi:BPMNShape>
    <bpmndi:BPMNShape id="Sh_S" bpmnElement="S"><dc:Bounds x="150" y="182" width="36" height="36" /></bpmndi:BPMNShape>
    <bpmndi:BPMNShape id="Sh_G" bpmnElement="G" isMarkerVisible="true"><dc:Bounds x="250" y="175" width="50" height="50" /></bpmndi:BPMNShape>
    <bpmndi:BPMNShape id="Sh_A" bpmnElement="A"><dc:Bounds x="400" y="80" width="100" height="80" /></bpmndi:BPMNShape>
    <bpmndi:BPMNShape id="Sh_B" bpmnElement="B"><dc:Bounds x="400" y="240" width="100" height="80" /></bpmndi:BPMNShape>
    <bpmndi:BPMNEdge id="E_SG" bpmnElement="F_SG"><di:waypoint x="186" y="200" /><di:waypoint x="250" y="200" /></bpmndi:BPMNEdge>
    <bpmndi:BPMNEdge id="E_GA" bpmnElement="F_GA"><di:waypoint x="275" y="175" /><di:waypoint x="275" y="120" /><di:waypoint x="400" y="120" /></bpmndi:BPMNEdge>
    <bpmndi:BPMNEdge id="E_GB" bpmnElement="F_GB"><di:waypoint x="275" y="225" /><di:waypoint x="275" y="280" /><di:waypoint x="400" y="280" /></bpmndi:BPMNEdge>
    <bpmndi:BPMNEdge id="E_AB" bpmnElement="F_AB"><di:waypoint x="450" y="120" /><di:waypoint x="450" y="280" /></bpmndi:BPMNEdge>
    <bpmndi:BPMNEdge id="E_BA" bpmnElement="F_BA"><di:waypoint x="500" y="240" /><di:waypoint x="540" y="240" /><di:waypoint x="540" y="120" /><di:waypoint x="500" y="120" /></bpmndi:BPMNEdge>
    <bpmndi:BPMNEdge id="E_M"bpmnElement="M"><di:waypoint x="470" y="160" /><di:waypoint x="470" y="400" /></bpmndi:BPMNEdge>
  </bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</bpmn:definitions>`;

type End = { id?: string; position?: [number, number] };

const edgesOf = (elements: ReturnType<typeof importBpmnXml>['elements']) =>
  new Map(
    elements
      .filter(element => element.type === 'connector')
      .map(element => [
        (element.interchange as Record<string, { id?: string }>).bpmn.id,
        {
          source: element.source as End,
          target: element.target as End,
        },
      ])
  );

/** The four side midpoints and the centre, as a connector end stores them. */
const TOP: [number, number] = [0.5, 0];
const BOTTOM: [number, number] = [0.5, 1];
const LEFT: [number, number] = [0, 0.5];
const RIGHT: [number, number] = [1, 0.5];
const CENTRE: [number, number] = [0.5, 0.5];

/** Pool P2 and the x the message flow lands on its top side, as the file draws them. */
const P2_X = 100;
const P2_W = 700;
const M_LANDS_AT_X = 470;
const DIGITS = 6;

describe('the side a flow leaves and enters by (#777)', () => {
  const edges = edgesOf(importBpmnXml(FLOW_SIDES, {}).elements);

  it('reads the side off the first and last waypoint', () => {
    // An event's right cardinal point, into the gateway's left vertex.
    expect(edges.get('F_SG')?.source.position).toEqual(RIGHT);
    expect(edges.get('F_SG')?.target.position).toEqual(LEFT);
  });

  it('leaves a gateway by the vertex the file drew, not a diagonal edge', () => {
    expect(edges.get('F_GA')?.source.position).toEqual(TOP);
    expect(edges.get('F_GA')?.target.position).toEqual(LEFT);
    expect(edges.get('F_GB')?.source.position).toEqual(BOTTOM);
    expect(edges.get('F_GB')?.target.position).toEqual(LEFT);
  });

  it('keeps the centre when a waypoint sits inside the shape', () => {
    // Signavio's habit: the first and last waypoints at the two centres.
    expect(edges.get('F_AB')?.source.position).toEqual(CENTRE);
    expect(edges.get('F_AB')?.target.position).toEqual(CENTRE);
  });

  it("names no side on a centre-only kind, the model's own list", () => {
    // The reader keeps its own copy so the headless entry never loads the
    // model; this holds the copy to the table the connector manager reads.
    const centreOnly = (
      Object.entries(BPMN_CENTRE_ANCHORED) as [BpmnNodeKind, boolean][]
    )
      .filter(([, only]) => only)
      .map(([kind]) => kind);
    expect([...BPMN_CENTRE_ONLY_KINDS].sort()).toEqual(centreOnly.sort());
  });

  it('breaks a tie on a corner by the segment the flow runs along', () => {
    // B's top-right corner, then a horizontal run: the right side, not the top.
    expect(edges.get('F_BA')?.source.position).toEqual(RIGHT);
    expect(edges.get('F_BA')?.target.position).toEqual(RIGHT);
  });

  it("keeps a message flow's offset along a pool's side", () => {
    const flow = edges.get('M');
    expect(flow?.source.position).toEqual(BOTTOM);
    const [x, y] = flow?.target.position ?? [];
    expect(y).toBe(TOP[1]);
    expect(x).toBeCloseTo((M_LANDS_AT_X - P2_X) / P2_W, DIGITS);
  });

  it('writes the first and last waypoint back from those anchors', () => {
    // Headless (no `absolutePath`): the export's fallback must start at the
    // anchor, or a second read would find the centre and lose the side.
    const written = exportBpmnXml(
      boardFromProps(importBpmnXml(FLOW_SIDES, {}).elements)
    );
    const again = edgesOf(importBpmnXml(written, {}).elements);
    // Not 'M': the export drops a message flow whose end is a pool (#829) —
    // `nodeOf` in `export.ts` knows nodes only.
    const ids = ['F_SG', 'F_GA', 'F_GB', 'F_AB', 'F_BA'];
    expect(ids.map(id => again.get(id))).toEqual(ids.map(id => edges.get(id)));
  });
});
