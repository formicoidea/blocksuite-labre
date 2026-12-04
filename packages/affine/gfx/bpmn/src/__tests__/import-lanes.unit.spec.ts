import type { BpmnLane, BpmnPoolElementModel } from '@labre/affine-model';
import { Bound } from '@labre/global/gfx';
import { describe, expect, it } from 'vitest';

import { bpmnLaneOf } from '../facts';
import { importBpmnXml } from '../import';

/**
 * Why this spec exists: the reader swept every node a file did not draw onto a
 * grid BESIDE the drawing, lanes or not, so a `.bpmn` with a `laneSet` and no
 * diagram came back with its lanes drawn and its nodes outside the pool and
 * every lane (recette 2026-12-04; the Labre connector laid them out again
 * itself). A node a lane names is now seated in that lane's band, centred on
 * the band's axis, after what the band already holds, in the column of its rank
 * along the flows — and a pool whose frame Labre chose grows to hold it.
 *
 * Asserted on what the reader RETURNS (positions and the pool's lanes), read
 * through `bpmnLaneOf`, the attribution the audit and the exporter use.
 */

type Props = Record<string, unknown>;

const NS = 'xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"';

/** A process with two lanes and no diagram at all: the pool is minted. */
const UNDRAWN = `<?xml version="1.0" encoding="UTF-8"?>
<definitions ${NS} id="D" targetNamespace="urn:t">
  <process id="Proc">
    <laneSet id="LS">
      <lane id="L1" name="Customer">
        <flowNodeRef>S</flowNodeRef><flowNodeRef>T2</flowNodeRef>
      </lane>
      <lane id="L2" name="Sales">
        <flowNodeRef>T1</flowNodeRef><flowNodeRef>E</flowNodeRef>
      </lane>
    </laneSet>
    <startEvent id="S" name="Order placed" />
    <task id="T1" name="Check stock" />
    <task id="T2" name="Pay" />
    <endEvent id="E" name="Done" />
    <sequenceFlow id="F1" sourceRef="S" targetRef="T1" />
    <sequenceFlow id="F2" sourceRef="T1" targetRef="T2" />
    <sequenceFlow id="F3" sourceRef="T2" targetRef="E" />
  </process>
</definitions>
`;

/** A participant, two drawn lanes, one drawn task and one the file left out. */
const HALF_DRAWN = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
    xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
    xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="D" targetNamespace="urn:t">
  <bpmn:collaboration id="C">
    <bpmn:participant id="P" name="Sales" processRef="Proc" />
  </bpmn:collaboration>
  <bpmn:process id="Proc">
    <bpmn:laneSet id="LS">
      <bpmn:lane id="L1" name="Front office">
        <bpmn:flowNodeRef>T1</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>T3</bpmn:flowNodeRef>
      </bpmn:lane>
      <bpmn:lane id="L2" name="Back office" />
    </bpmn:laneSet>
    <bpmn:task id="T1" name="Drawn" />
    <bpmn:task id="T3" name="Not drawn" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Dia">
    <bpmndi:BPMNPlane id="Pl" bpmnElement="C">
      <bpmndi:BPMNShape id="S_P" bpmnElement="P" isHorizontal="true">
        <dc:Bounds x="0" y="0" width="900" height="400" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="S_L1" bpmnElement="L1" isHorizontal="true">
        <dc:Bounds x="30" y="0" width="870" height="200" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="S_L2" bpmnElement="L2" isHorizontal="true">
        <dc:Bounds x="30" y="200" width="870" height="200" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="S_T1" bpmnElement="T1">
        <dc:Bounds x="100" y="40" width="180" height="108" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
`;

const boxOf = (props: Props) => Bound.deserialize(String(props.xywh));
const sourceIdOf = (props: Props) =>
  (props.interchange as { bpmn?: { id?: string } } | undefined)?.bpmn?.id;

function read(xml: string) {
  const { elements } = importBpmnXml(xml);
  const pool = elements.find(props => props.type === 'bpmnPool') as Props;
  const node = (id: string) =>
    elements.find(
      props => props.type === 'bpmnNode' && sourceIdOf(props) === id
    ) as Props;
  // The pool as the facts read it: a frame and its lanes, no Y.Map behind.
  const model = {
    elementBound: boxOf(pool),
    lanes: pool.lanes as BpmnLane[],
  } as unknown as BpmnPoolElementModel;
  const laneOf = (id: string) => bpmnLaneOf(model, boxOf(node(id)))?.id;
  const centreY = (id: string) => boxOf(node(id)).center[1];
  return { elements, pool, node, laneOf, centreY };
}

describe('undrawn nodes are seated in the lane that names them', () => {
  it('puts each node in its lane, inside the pool', () => {
    const { pool, node, laneOf } = read(UNDRAWN);
    expect(laneOf('S')).toBe('L1');
    expect(laneOf('T2')).toBe('L1');
    expect(laneOf('T1')).toBe('L2');
    expect(laneOf('E')).toBe('L2');
    const frame = boxOf(pool);
    for (const id of ['S', 'T1', 'T2', 'E']) {
      expect(frame.contains(boxOf(node(id))), id).toBe(true);
    }
  });

  it('aligns a lane’s nodes on its centre line', () => {
    // An event and a task of one row share their axis, so the flow between
    // them runs straight.
    const { centreY } = read(UNDRAWN);
    expect(centreY('S')).toBeCloseTo(centreY('T2'));
    expect(centreY('T1')).toBeCloseTo(centreY('E'));
    expect(centreY('T1')).toBeGreaterThan(centreY('S'));
  });

  it('orders them along the flow, across lanes', () => {
    const { node } = read(UNDRAWN);
    const x = (id: string) => boxOf(node(id)).x;
    expect(x('S')).toBeLessThan(x('T1'));
    expect(x('T1')).toBeLessThan(x('T2'));
    expect(x('T2')).toBeLessThan(x('E'));
  });

  it('grows a pool Labre framed until every lane holds its nodes and names', () => {
    const { elements, pool } = read(UNDRAWN);
    const frame = boxOf(pool);
    // Every label hangs inside the frame of the process it names.
    for (const label of elements.filter(props => props.role === 'bpmn:label')) {
      expect(frame.contains(boxOf(label))).toBe(true);
    }
    // A 108-unit task fits its band with room around it.
    const lanes = pool.lanes as BpmnLane[];
    const total = lanes.reduce((sum, lane) => sum + lane.size, 0);
    for (const lane of lanes) {
      expect((frame.h * lane.size) / total).toBeGreaterThan(108);
    }
  });

  it('seats a node the file left out after the row it drew, in a frame it keeps', () => {
    const { pool, node, laneOf, centreY } = read(HALF_DRAWN);
    expect(laneOf('T3')).toBe('L1');
    // After the drawn task, never on top of it, on the band's axis (0–200).
    expect(boxOf(node('T3')).x).toBeGreaterThan(280);
    expect(centreY('T3')).toBeCloseTo(100);
    // The drawn task is the file's, and so is the frame.
    expect(node('T1').xywh).toBe(new Bound(100, 40, 180, 108).serialize());
    expect(pool.xywh).toBe(new Bound(0, 0, 900, 400).serialize());
  });

  it('seats the lane’s nodes clear of a node no lane names', () => {
    // T1 is in no lane: swept as before, and the pool minted round it. The
    // seated nodes continue the row after it rather than landing on it.
    const xml = UNDRAWN.replace('<flowNodeRef>T1</flowNodeRef>', '');
    const { pool, node } = read(xml);
    const swept = boxOf(node('T1'));
    expect(boxOf(pool).contains(swept)).toBe(true);
    for (const id of ['S', 'T2', 'E']) {
      expect(boxOf(node(id)).isIntersectWithBound(swept), id).toBe(false);
    }
  });
});
