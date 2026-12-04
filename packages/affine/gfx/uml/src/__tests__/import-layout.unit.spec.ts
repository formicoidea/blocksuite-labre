import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { SerializedElementProps } from '@labre/affine-block-surface';
import { Bound } from '@labre/global/gfx';
import { describe, expect, it } from 'vitest';

import { UML_DIAGRAM_BOX } from '../consts';
import {
  UML_IMPORT_MARGIN,
  umlElementsFromModel,
  umlInventLayout,
} from '../import';
import {
  UML_DRAWIO_IMPORT,
  UML_PLANTUML_IMPORT,
  umlMeasuredImports,
} from '../interchange';
import * as headless from '../interchange-headless';
import type { UmlModel } from '../model';
import { UML_ROLE } from '../roles';

/**
 * What an imported UML board LOOKS like, measured on the elements a reader
 * writes. Five findings of the connector recette of 2026-12-04, each of which
 * the host was patching after every import (`uml-fit.ts` in the Labre app):
 *
 *  - a draw.io class kept the file's height (86) while its compartments were
 *    laid out for the stencil's three attribute lines, so the operations were
 *    written below the box in a tier zero units tall;
 *  - an end label was placed on the line between the two node CENTRES, so a
 *    multiplicity was written inside its own class;
 *  - a label wider than twice the anchor distance reached back over the class
 *    on a horizontal end (the geometry itself is held by
 *    `connector-end-labels.unit.spec.ts` in `affine/model`);
 *  - a PlantUML row kept declaration order, so `Commande *-- Ligne` with
 *    `Client` declared between them drew the composition through Client;
 *  - the diagram frame was floored at the toolbar's 1400 × 900, so two
 *    classes sat in a mostly empty sheet, and the host copied the frame's
 *    unexported margin to shrink it.
 */

type Box = { x: number; y: number; w: number; h: number };

const boxOf = (element: SerializedElementProps): Box => {
  const { x, y, w, h } = Bound.deserialize(element['xywh'] as string);
  return { x, y, w, h };
};

const rectOf = (xywh: unknown): Box => {
  const [x, y, w, h] = xywh as number[];
  return { x, y, w, h };
};

/** Strict overlap: two boxes sharing only an edge do not overlap. */
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const strictlyInside = ([px, py]: number[], b: Box) =>
  px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h;

const centre = (b: Box) => [b.x + b.w / 2, b.y + b.h / 2];

const nodes = (elements: readonly SerializedElementProps[]) =>
  elements.filter(element => element['type'] === 'umlNode');

const nodeById = (elements: readonly SerializedElementProps[], id: string) =>
  elements.find(element => element['id'] === id)!;

const connectors = (elements: readonly SerializedElementProps[]) =>
  elements.filter(element => element['type'] === 'connector');

const endsOf = (
  elements: readonly SerializedElementProps[],
  connector: SerializedElementProps
) => {
  const source = (connector['source'] as { id: string }).id;
  const target = (connector['target'] as { id: string }).id;
  return {
    source,
    target,
    from: boxOf(nodeById(elements, source)),
    to: boxOf(nodeById(elements, target)),
  };
};

const plantuml = (source: string) =>
  UML_PLANTUML_IMPORT.run(`@startuml\n${source}\n@enduml`, {}).elements;

const drawio = (cells: string) =>
  UML_DRAWIO_IMPORT.run(
    `<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel>`,
    {}
  ).elements;

const HERE = dirname(fileURLToPath(import.meta.url));
const corpus = (name: string) =>
  readFileSync(join(HERE, 'corpus', name), 'utf8');

describe('a class read from a file is sized from its compartments', () => {
  const cell = (id: string, x: number, h: number, value: string) =>
    `<mxCell id="${id}" value="${value}" style="verticalAlign=top;align=left;overflow=fill;html=1;" vertex="1" parent="1"><mxGeometry x="${x}" y="0" width="160" height="${h}" as="geometry"/></mxCell>`;
  const members = (attributes: number, operations: number) =>
    [
      '&lt;p&gt;&lt;b&gt;Commande&lt;/b&gt;&lt;/p&gt;&lt;hr/&gt;&lt;p&gt;',
      Array.from({ length: attributes }, (_, i) => `+a${i} : int`).join(
        '&lt;br/&gt;'
      ),
      '&lt;/p&gt;&lt;hr/&gt;&lt;p&gt;',
      Array.from({ length: operations }, (_, i) => `+op${i}() : void`).join(
        '&lt;br/&gt;'
      ),
      '&lt;/p&gt;',
    ].join('');

  it('holds every compartment inside the box, operations included', () => {
    // The recette's class: 86 tall in the file, three attributes, two
    // operations — more than the stencil's layout fits in 86.
    const elements = drawio(cell('c', 0, 86, members(3, 2)));
    const [node] = nodes(elements);
    const box = boxOf(node);
    const tier = (role: string) =>
      boxOf(elements.find(element => element['role'] === role)!);
    const operations = tier(UML_ROLE.operations);

    expect(box.h).toBeGreaterThan(86);
    // Two lines of 13-unit text, at least.
    expect(operations.h).toBeGreaterThanOrEqual(2 * 13);
    for (const role of [UML_ROLE.name, UML_ROLE.attributes]) {
      expect(tier(role).y + tier(role).h).toBeLessThanOrEqual(operations.y);
    }
    expect(operations.y + operations.h).toBeLessThanOrEqual(box.y + box.h);
  });

  it('keeps the file’s height, and the stencil, when the stencil holds', () => {
    const elements = drawio(cell('c', 0, 160, members(1, 1)));
    expect(boxOf(nodes(elements)[0]).h).toBe(160);
  });

  it('counts the lines the renderer PAINTS when the editor passes its measure', () => {
    // A stand-in for `umlTierWrapper`: every member wraps onto three lines at
    // this width, which the file's own line count cannot know.
    const faces: { fontSize?: number; width: number }[] = [];
    const measured = umlMeasuredImports((face, width) => {
      faces.push({ fontSize: face.fontSize, width });
      return () => 3;
    });
    const { elements } = measured.drawio.run(
      `<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cell('c', 0, 160, members(1, 1))}</root></mxGraphModel>`,
      {}
    );
    const box = boxOf(nodes(elements)[0]);
    const operations = boxOf(
      elements.find(element => element['role'] === UML_ROLE.operations)!
    );

    // Name 3 lines, attributes 3, operations 3: taller than the file's 160.
    expect(box.h).toBeGreaterThan(160);
    expect(operations.h).toBeGreaterThanOrEqual(3 * 13);
    expect(operations.y + operations.h).toBeLessThanOrEqual(box.y + box.h);
    // Measured at the tiers' own faces and at the compartment's width.
    expect(new Set(faces.map(f => f.fontSize))).toEqual(new Set([16, 13]));
    expect(faces.every(f => f.width > 0 && f.width < 160)).toBe(true);
  });
});

describe('an end label is written beside its class, never inside it', () => {
  it('on a PlantUML association, at both ends', () => {
    const elements = plantuml('class A\nclass B\nA "1" *-- "0..* items" B');
    const [connector] = connectors(elements);
    const { from, to } = endsOf(elements, connector);
    const source = rectOf(connector['sourceLabelXYWH']);
    const target = rectOf(connector['targetLabelXYWH']);

    // The stored boxes are 60 wide; the renderer keeps a label's CENTRE and
    // takes its measured size, so a narrower label is inside these boxes and
    // clears the classes too.
    for (const label of [source, target]) {
      expect(overlaps(label, from)).toBe(false);
      expect(overlaps(label, to)).toBe(false);
    }
    // And each still by its own end.
    const distance = (a: number[], b: number[]) =>
      Math.hypot(a[0] - b[0], a[1] - b[1]);
    expect(distance(centre(source), centre(from))).toBeLessThan(
      distance(centre(source), centre(to))
    );
    expect(distance(centre(target), centre(to))).toBeLessThan(
      distance(centre(target), centre(from))
    );
  });

  // Coordinates are the file's: a line 1e300 long walked the anchor 4 units
  // at a time, and past 2^53 a step adds nothing, so the walk never ended.
  it('places a label in bounded time on a line of absurd length', () => {
    const model: UmlModel = {
      diagram: { id: 'd', kind: 'class', name: 'Far', heading: 'class Far' },
      classifiers: ['A', 'B'].map(id => ({
        id,
        name: id,
        keywords: [],
        isAbstract: false,
        kind: 'class' as const,
        attributes: [],
        operations: [],
        slots: [],
        lines: { attributes: [], operations: [] },
      })),
      packages: [],
      actors: [],
      useCases: [],
      subjects: [],
      notes: [],
      components: [],
      ports: [],
      artifacts: [],
      nodes: [],
      activities: [],
      stateMachines: [],
      interactions: [],
      relations: [
        {
          kind: 'association',
          sourceId: 'A',
          targetId: 'B',
          sourceEnd: { multiplicity: { lower: 1, upper: 1 }, raw: '1' },
        },
      ],
      warnings: [],
    };
    // Overlapping the far class on purpose, so the label never clears it.
    const { elements } = umlElementsFromModel([model], {
      formatId: 'test',
      layout: {
        boxes: {
          A: { x: 0, y: 0, w: 1e300, h: 1e300 },
          B: { x: 1e299, y: 1e299, w: 200, h: 120 },
        },
      },
    });
    expect(connectors(elements)[0]['sourceLabelXYWH']).toHaveLength(4);
  });

  it('on draw.io’s own class example', () => {
    const { elements } = UML_DRAWIO_IMPORT.run(
      corpus('drawio-class-iwlayer.decoded.xml'),
      {}
    );
    const labelled = connectors(elements).filter(
      connector =>
        connector['sourceLabelXYWH'] !== undefined ||
        connector['targetLabelXYWH'] !== undefined
    );
    expect(labelled.length).toBeGreaterThan(0);
    for (const connector of labelled) {
      const { from, to } = endsOf(elements, connector);
      for (const key of ['sourceLabelXYWH', 'targetLabelXYWH']) {
        if (connector[key] === undefined) continue;
        const label = rectOf(connector[key]);
        expect(overlaps(label, from)).toBe(false);
        expect(overlaps(label, to)).toBe(false);
      }
    }
  });
});

describe('the invented layout draws related classes as neighbours', () => {
  /** Whether the straight line between two centres runs through `box`. */
  const crosses = (a: number[], b: number[], box: Box) =>
    Array.from({ length: 101 }, (_, i) => i / 100).some(t =>
      strictlyInside([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], box)
    );

  const noLinkCrossesAThirdClass = (
    elements: readonly SerializedElementProps[]
  ) => {
    for (const connector of connectors(elements)) {
      const { source, target, from, to } = endsOf(elements, connector);
      for (const node of nodes(elements)) {
        if (node['id'] === source || node['id'] === target) continue;
        expect(crosses(centre(from), centre(to), boxOf(node))).toBe(false);
      }
    }
  };

  it('the recette’s three classes', () => {
    noLinkCrossesAThirdClass(
      plantuml('class Commande\nclass Client\nclass Ligne\nCommande *-- Ligne')
    );
  });

  it('a chain declared out of order, with a hierarchy under it', () => {
    noLinkCrossesAThirdClass(
      plantuml(
        [
          'class A',
          'class X',
          'class C',
          'class B',
          'A -- B',
          'B -- C',
          'class D',
          'class E',
          'A <|-- E',
          'C <|-- D',
        ].join('\n')
      )
    );
  });

  // A reader runs on a server, on any file (`interchange-linear-time` in
  // `affine/all`): a first ordering searched the rest of the row for each
  // neighbour, and a chain whose links are declared far apart, with unrelated
  // classes between them, was quadratic (16 000 classes: 1.5 s → 10.6 s).
  it('orders a row in linear time, however far apart a chain is declared', () => {
    const n = 15_000;
    const id = (prefix: string, i: number) => `${prefix}${i}`;
    const nodes = [
      { id: id('C', 0), size: { w: 200, h: 120 } },
      ...Array.from({ length: n }, (_, i) => ({
        id: id('U', i),
        size: { w: 200, h: 120 },
      })),
      ...Array.from({ length: n }, (_, i) => ({
        id: id('C', i + 1),
        size: { w: 200, h: 120 },
      })),
    ];
    const relations = Array.from({ length: n }, (_, i) => ({
      kind: 'association' as const,
      sourceId: id('C', i),
      targetId: id('C', i + 1),
    }));
    const started = performance.now();
    const boxes = umlInventLayout(nodes, relations);
    expect(performance.now() - started).toBeLessThan(1_500);
    // The chain is drawn first, link by link, the unrelated classes after it.
    expect(boxes.get('C1')!.x).toBeLessThan(boxes.get('U0')!.x);
  });
});

describe('the diagram frame fits what it holds', () => {
  it('is the drawing plus its margin, not the toolbar’s 1400 × 900', () => {
    const elements = plantuml('class A\nclass B\nA -- B');
    const frame = boxOf(
      elements.find(element => element['type'] === 'umlDiagram')!
    );
    const drawn = nodes(elements).map(boxOf);
    const right = Math.max(...drawn.map(b => b.x + b.w));
    const bottom = Math.max(...drawn.map(b => b.y + b.h));

    expect(frame.w).toBeLessThan(UML_DIAGRAM_BOX.w);
    expect(frame.h).toBeLessThan(UML_DIAGRAM_BOX.h);
    expect(frame.x + frame.w).toBe(right + UML_IMPORT_MARGIN);
    expect(frame.y + frame.h).toBe(bottom + UML_IMPORT_MARGIN);
    for (const box of drawn)
      expect(strictlyInside(centre(box), frame)).toBe(true);
  });

  it('keeps the toolbar’s size for a sheet with nothing on it', () => {
    const empty: UmlModel = {
      diagram: {
        id: 'd',
        kind: 'class',
        name: 'Empty',
        heading: 'class Empty',
      },
      classifiers: [],
      packages: [],
      actors: [],
      useCases: [],
      subjects: [],
      notes: [],
      components: [],
      ports: [],
      artifacts: [],
      nodes: [],
      activities: [],
      stateMachines: [],
      interactions: [],
      relations: [],
      warnings: [],
    };
    const { elements } = umlElementsFromModel([empty], { formatId: 'test' });
    const frame = boxOf(elements[0]);
    expect([frame.w, frame.h]).toEqual([UML_DIAGRAM_BOX.w, UML_DIAGRAM_BOX.h]);
  });

  it('exports the sheet size and the margin from the headless entry', () => {
    expect(headless.UML_DIAGRAM_BOX).toBe(UML_DIAGRAM_BOX);
    expect(headless.UML_IMPORT_MARGIN).toBe(UML_IMPORT_MARGIN);
  });
});
