import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import {
  applyMorph,
  backgroundInstanceZoneBand,
  backgroundInstanceZones,
  backgroundPlot,
  morphToolbarConfig,
  READING_PROPOSAL_WIDGET,
  ReadingManager,
} from '@labre/affine/blocks/surface';
import type { ConnectorTool } from '@labre/affine/gfx/connector';
// Straight off the framework package, as the connector and template specs
// already reach for theirs: `@labre/affine` re-exports the blocks, not the
// framework modules.
import {
  BPMN_MORPH_SPEC,
  BPMN_POOL_BACKGROUND,
  BPMN_ROLE,
  BPMN_ROLE_OF_KIND,
  bpmnBoardOf,
  bpmnLaneOf,
  bpmnMorphProps,
  bpmnNodeProps,
  bpmnPoolOf,
  exportBpmnXml,
  importBpmnXml,
  materializeBpmnImport,
  reportBpmnImport,
} from '@labre/affine-gfx-bpmn';
import {
  type BpmnNodeElementModel,
  type BpmnNodeKind,
  type BpmnPoolElementModel,
  ConnectorElementModel,
  ConnectorMode,
  GroupElementModel,
  PointStyle,
  ShapeElementModel,
  StrokeStyle,
  TextElementModel,
} from '@labre/affine/model';
import {
  COMMAND_USAGE_KEY,
  ToolbarContext,
  toolbarModuleKey,
  ToolbarRegistryIdentifier,
} from '@labre/affine/shared/services';
import {
  AFFINE_TOOLBAR_WIDGET,
  type AffineToolbarWidget,
} from '@labre/affine/widgets/toolbar';
import {
  type AnyCommandDescriptor,
  getCommandsForSurface,
  getRegisteredCommands,
  isCommandAvailable,
  runCommand,
  SENIOR_MENU_RANKED_SLOTS,
} from '@labre/affine/std';
import { edgelessToolbarSlotsContext } from '@labre/affine/widgets/edgeless-toolbar';
import { ContextProvider } from '@lit/context';
import { render, type TemplateResult } from 'lit';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * The BPMN sub-menu popover. Not exported by the framework package — it is a
 * custom element `effects()` registers — so it is reached the way the senior
 * button reaches it, by tag name.
 */
type BpmnMenuElement = HTMLElement & {
  edgeless: EdgelessRootBlockComponent;
  updateComplete: Promise<unknown>;
  /** Re-reads the usage measure: the selection is recomputed per render. */
  requestUpdate: () => void;
  /** `EdgelessCommandMenu`'s own selection — what `render()` maps to buttons. */
  commands: AnyCommandDescriptor[];
};

describe('BPMN framework elements', () => {
  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    return cleanup;
  });

  test('each flow-object node is a native shape with its kind', () => {
    const surface = getSurface(window.doc, window.editor).model;

    const cases = [
      { kind: 'startEvent', shapeType: 'ellipse' },
      { kind: 'endEvent', shapeType: 'ellipse' },
      { kind: 'task', shapeType: 'rect' },
      { kind: 'gatewayExclusive', shapeType: 'diamond' },
    ] as const;

    for (const { kind, shapeType } of cases) {
      const id = surface.addElement({
        type: 'bpmnNode',
        kind,
        shapeType,
        xywh: '[0,0,80,80]',
      });
      const model = surface.getElementById(id) as BpmnNodeElementModel;
      expect(model.type).toBe('bpmnNode');
      expect(model.kind).toBe(kind);
      expect(model.shapeType).toBe(shapeType);
      // Inherits native shape behaviour, and keeps the native anchors of its
      // outline: a flow object is not centre-only (BPMN_CENTRE_ANCHORED).
      expect(model instanceof ShapeElementModel).toBe(true);
      expect(model.centerAnchorOnly).toBe(false);
    }
  });

  test('pool is a non-connectable background with an editable name', () => {
    const surface = getSurface(window.doc, window.editor).model;

    const id = surface.addElement({ type: 'bpmnPool', xywh: '[0,0,560,200]' });
    const pool = surface.getElementById(id) as BpmnPoolElementModel;
    expect(pool.type).toBe('bpmnPool');
    expect(pool.name).toBe('Pool');
    expect(pool.resizeEnabled).toBe(true);
    expect(pool.connectable).toBe(false);
  });

  test('a sequence flow connects two nodes', async () => {
    const surface = getSurface(window.doc, window.editor).model;

    const startId = surface.addElement({
      type: 'bpmnNode',
      kind: 'startEvent',
      shapeType: 'ellipse',
      xywh: '[0,0,56,56]',
    });
    const taskId = surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      shapeType: 'rect',
      xywh: '[300,0,120,72]',
    });

    const connId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Orthogonal,
      source: { id: startId, position: [0.5, 0.5] },
      target: { id: taskId, position: [0.5, 0.5] },
    });

    await wait(200);

    const connector = surface.getElementById(connId) as ConnectorElementModel;
    expect(connector.path.length).toBeGreaterThan(0);
    expect(connector.source.id).toBe(startId);
    expect(connector.target.id).toBe(taskId);
  });
});

/**
 * Lanes (couloirs) end to end (B4).
 *
 * The unit suite owns what the three operations write. This one owns what only
 * a real editor can answer: that the registered commands reach them, that the
 * partition they build is the one the audit reads elements against, and that
 * the whole thing comes back off in one press of ctrl+z.
 */
describe('BPMN pool lanes', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const command = (id: string): AnyCommandDescriptor => {
    const found = getRegisteredCommands(edgeless.std).find(c => c.id === id);
    expect(found, id).toBeDefined();
    return found!;
  };

  /** Invoke through the bottleneck, exactly as the contextual toolbar does. */
  const invoke = async (id: string) => {
    runCommand(edgeless.std, command(id), {
      surface: 'contextual-toolbar',
      source: 'toolbar:general',
    });
    await wait();
  };

  const addPool = (xywh = '[0,0,600,400]') => {
    const surface = getSurface(window.doc, window.editor).model;
    const id = surface.addElement({
      type: 'bpmnPool',
      role: 'bpmn:pool',
      xywh,
    });
    const pool = surface.getElementById(id) as BpmnPoolElementModel;
    // Selecting is what makes the lane commands available at all: they are
    // `availability: 'selection'`, because a lane divides a pool that exists.
    edgeless.gfx.selection.set({ elements: [id], editing: false });
    return pool;
  };

  test('a fresh pool writes no `lanes` key at all', () => {
    const pool = addPool();
    // The whole of the compatibility promise, stated on a live document: a pool
    // that has no lane is byte-identical to one authored before the field
    // existed. No migration, no schema version bump.
    expect(pool.lanes).toBeUndefined();
    expect(pool.yMap.has('lanes')).toBe(false);
    expect(pool.serialize()).not.toHaveProperty('lanes');
  });

  test('the commands divide the pool, and the audit reads the division', async () => {
    const pool = addPool();

    await invoke('bpmn.addLane');
    await invoke('bpmn.addLane');

    const lanes = pool.lanes!;
    expect(lanes).toHaveLength(2);
    // Two lanes of equal weight: the second took the average of the first.
    expect(lanes[0].size).toBe(lanes[1].size);
    // Named on creation (PO recette, 2026-08-26) — which is what makes the
    // first click visible: a titled band appears on a pool that had none.
    expect(lanes.map(lane => lane.name)).toEqual(['Lane 1', 'Lane 2']);

    // Rename the top one through the same path the in-place editor uses.
    const surface = getSurface(window.doc, window.editor).model;
    surface.updateElement(pool.id, {
      lanes: lanes.map((lane, i) =>
        i === 0 ? { ...lane, name: 'Front office' } : lane
      ),
    });
    await wait();
    expect(pool.lanes?.[0].name).toBe('Front office');
    // …and the other keeps the name it was created with: renaming one lane is
    // one lane's business.
    expect(pool.lanes?.[1].name).toBe('Lane 2');

    // A task dropped in the LOWER half of the pool's plot.
    const [px, py, pw, ph] = pool.deserializedXYWH;
    const plot = backgroundPlot(BPMN_POOL_BACKGROUND, pw, ph);
    const taskId = surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: 'bpmn:task',
      shapeType: 'rect',
      xywh: `[${px + plot.x0 + 40},${py + plot.y0 + plot.height * 0.7},120,72]`,
    });
    const task = surface.getElementById(taskId) as BpmnNodeElementModel;

    const zones = backgroundInstanceZones(
      BPMN_POOL_BACKGROUND,
      pool as unknown as Readonly<Record<string, unknown>>
    );
    expect(zones.map(zone => zone.id)).toEqual([
      `lane:${lanes[0].id}`,
      `lane:${lanes[1].id}`,
    ]);
    expect(zones[0].name).toBe('Front office');

    // Asked, not recomputed. `bpmnLaneOf` IS the centre-against-plot-ratios
    // arithmetic this spec used to spell out inline, and it is the same
    // arithmetic the audit runs — so the question a rule will ask is the
    // question answered here, on a real editor, against a real dropped task.
    expect(bpmnLaneOf(pool, task.elementBound)?.id).toBe(lanes[1].id);
    expect(bpmnPoolOf([pool], task.elementBound)).toBe(pool);
  });

  test('the reading panel names the lane a task is drawn in', async () => {
    // Why: the panel could say what a task is and what follows it, not which
    // lane it is in. It must name the lane the way the pool paints it — the
    // user's own name — under the framework's heading, not Wardley's.
    const pool = addPool();
    const surface = getSurface(window.doc, window.editor).model;
    surface.updateElement(pool.id, {
      lanes: [
        { id: 'front', name: 'Front office', size: 1 },
        { id: 'back', name: 'Back office', size: 1 },
      ],
    });
    const [px, py, pw, ph] = pool.deserializedXYWH;
    const plot = backgroundPlot(BPMN_POOL_BACKGROUND, pw, ph);
    const taskId = surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: 'bpmn:task',
      shapeType: 'rect',
      xywh: `[${px + plot.x0 + 40},${py + plot.y0 + plot.height * 0.6},120,72]`,
    });

    edgeless.std.get(ReadingManager).open(taskId);
    await wait(250);
    const widget = edgeless.widgetComponents[READING_PROPOSAL_WIDGET];
    await widget?.updateComplete;
    const field = widget?.shadowRoot?.querySelector(
      '[data-testid="reading-phase"]'
    );

    expect(field?.textContent).toContain('Lane');
    expect(field?.textContent).toContain('Back office');
    expect(field?.textContent).not.toContain('Evolution phase');
  });

  test('a lane’s title band belongs to the lane, not to a gutter', () => {
    const pool = addPool();
    const surface = getSurface(window.doc, window.editor).model;
    surface.updateElement(pool.id, {
      lanes: [
        { id: 'top', name: 'Front office', size: 1 },
        { id: 'bottom', name: 'Back office', size: 1 },
      ],
    });

    const [px, py, pw, ph] = pool.deserializedXYWH;
    const plot = backgroundPlot(BPMN_POOL_BACKGROUND, pw, ph);
    const zones = backgroundInstanceZones(
      BPMN_POOL_BACKGROUND,
      pool as unknown as Readonly<Record<string, unknown>>
    );

    // The strip is CHROME inside the lane, so the zone rects still cover the
    // whole plot: an element sitting ON a title band is in that lane, which is
    // what BPMN means by the band belonging to it.
    expect(zones.map(zone => zone.rect)).toEqual([
      { x: 0, y: 0, w: 1, h: 0.5 },
      { x: 0, y: 0.5, w: 1, h: 0.5 },
    ]);

    const strip = backgroundInstanceZoneBand(
      BPMN_POOL_BACKGROUND,
      zones[1],
      plot
    );
    expect(strip).not.toBeNull();

    // A small node whose centre lands squarely on the lower lane's strip.
    const cx = px + strip!.x + strip!.w / 2;
    const cy = py + strip!.y + strip!.h / 2;
    const nodeId = surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: 'bpmn:task',
      shapeType: 'rect',
      xywh: `[${cx - 10},${cy - 10},20,20]`,
    });
    const bound = (surface.getElementById(nodeId) as BpmnNodeElementModel)
      .elementBound;

    // Asked through the facts, like the lane test above: the strip is chrome,
    // so the answer has to be the lane it is drawn in and not "no lane".
    expect(bpmnLaneOf(pool, bound)?.id).toBe('bottom');
  });

  test('removing the last lane takes the prop back out of the document', async () => {
    const pool = addPool();

    await invoke('bpmn.addLane');
    expect(pool.lanes).toHaveLength(1);

    await invoke('bpmn.removeLane');
    // Not `[]` — the KEY goes, so the pool returns to its pre-lane bytes.
    expect(pool.lanes).toBeUndefined();
    expect(pool.yMap.has('lanes')).toBe(false);
  });

  test('a lane is one undo step, and undoing it leaves no trace', async () => {
    const pool = addPool();

    await invoke('bpmn.addLane');
    await invoke('bpmn.addLane');
    expect(pool.lanes).toHaveLength(2);

    window.doc.undo();
    await wait();
    expect(pool.lanes).toHaveLength(1);

    window.doc.undo();
    await wait();
    // All the way back to a pool that never had a lane — the key included.
    expect(pool.lanes).toBeUndefined();
    expect(pool.yMap.has('lanes')).toBe(false);
  });

  test('the lane commands withdraw when no pool is selected', () => {
    addPool();
    edgeless.gfx.selection.clear();

    expect(command('bpmn.addLane').when?.(edgeless.std)).toBe(false);
    expect(command('bpmn.removeLane').when?.(edgeless.std)).toBe(false);
  });
});

/**
 * The descriptive-profile toolbox, on a real editor.
 *
 * BPMN is the first SHIPPED framework whose catalogue outgrows the fourteen
 * senior slots, so what `catalogue-overflow.spec.ts` proved on a synthetic
 * seventeen-command owner now has to hold for a framework a user actually
 * opens: the sub-menu collapses to thirteen ranked buttons plus "More
 * artefacts…" — fourteen, exactly the cap — and the panel behind that button is
 * the whole toolbox, in its sections.
 */
describe('the BPMN toolbox past fourteen', () => {
  let edgeless!: EdgelessRootBlockComponent;
  let menu!: BpmnMenuElement;
  let menuHost!: HTMLElement;

  beforeEach(async () => {
    // The usage measure is what the ranking reads, and it persists across
    // tests in this file. Start from silence so the row is the cold-start
    // thirteen — the authored head of the nominated fourteen — rather than
    // whatever an earlier scenario happened to click.
    localStorage.removeItem(COMMAND_USAGE_KEY);
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');

    // The popover, mounted the way the senior button mounts it. Its inner
    // slide menu consumes the toolbar's resize slot through Lit context, which
    // a standalone mount has to provide (a subject nobody ever fires).
    menu = document.createElement(
      'edgeless-bpmn-menu'
    ) as unknown as BpmnMenuElement;
    menu.edgeless = edgeless;
    menuHost = document.createElement('div');
    new ContextProvider(menuHost, {
      context: edgelessToolbarSlotsContext,
      initialValue: { resize: new Subject<{ w: number; h: number }>() },
    });
    menuHost.append(menu);
    document.body.append(menuHost);
    await menu.updateComplete;
    await wait(0);

    return () => {
      menuHost.remove();
      cleanup();
    };
  });

  const buttons = () =>
    Array.from(
      menu.shadowRoot?.querySelectorAll<HTMLElement>(
        'edgeless-tool-icon-button'
      ) ?? []
    );

  const catalogueWidget = () =>
    edgeless.widgetComponents['edgeless-artefact-catalogue-widget'];

  const catalogueRoot = () => catalogueWidget()?.shadowRoot ?? null;

  test('the sub-menu overflows: thirteen ranked slots plus More artefacts', () => {
    // 28 declared (26 plus the two lane moves, catalogue-only like the other
    // lane gestures), 15 of them nominated for the row — and the fifteen are all
    // that gets ranked (PO ruling of 2026-08-28). `bpmn.exportXml` draws
    // nothing you chose and is therefore in the catalogue and out of the
    // sub-menu, like the two lane gestures, however often it is invoked;
    // `bpmn.importXml` joined the nominations the same day (the PO decision
    // that reversed that reading for the import: a board comes FROM a file).
    //
    // The twenty-sixth is `bpmn.importSvg`, and the NOMINATION count is what
    // shows it declined the row: the visual-tier fallback lives in the
    // catalogue because the sub-menu carries the native format
    // (`docs/adr/0012`, P2). The catalogue grew, the fifteen did not.
    expect(
      getCommandsForSurface(edgeless.std, 'bpmn', 'catalogue')
    ).toHaveLength(28);
    expect(
      getCommandsForSurface(edgeless.std, 'bpmn', 'senior-menu')
    ).toHaveLength(15);
    expect(buttons()).toHaveLength(SENIOR_MENU_RANKED_SLOTS + 1);
  });

  test('the thirteen a first-time user meets open on a whole process', async () => {
    // The recette regression, on the real popover. `beforeEach` clears the
    // usage store, so this IS a first contact: both ranking axes collapse to
    // authored order and the row is the authored head of the nominated
    // fourteen.
    //
    // It used to read Start, Message start, Timer start, End, Message end,
    // Terminate end, Task — six events and a rectangle, with nothing to connect
    // them. Now it opens on a start, an end, a task, a branch, the arrow
    // between them, the frame they sit in, and the one arrow allowed to leave
    // it — and, since the row seats thirteen, the six that follow.
    //
    // Asserted on `menu.commands` — the mounted component's own selection,
    // which `render()` maps one-to-one onto the buttons. The buttons themselves
    // carry an icon and a `.tooltip` property and no label in the DOM, so there
    // is nothing text-shaped to read off them; the ranked-slot count above is
    // what ties this list to what is painted.
    expect(menu.commands.map(command => command.id)).toEqual([
      'bpmn.addStartEvent',
      'bpmn.addEndEvent',
      'bpmn.addTask',
      'bpmn.addExclusiveGateway',
      'bpmn.sequenceFlowTool',
      'bpmn.addPool',
      'bpmn.messageFlowTool',
      'bpmn.addUserTask',
      'bpmn.addServiceTask',
      'bpmn.addSubProcess',
      'bpmn.addCallActivity',
      'bpmn.addParallelGateway',
      'bpmn.addDataObject',
    ]);
    expect(menu.commands).toHaveLength(SENIOR_MENU_RANKED_SLOTS);
  });

  /**
   * The PO's own complaint, pinned on the real popover: they met "Export BPMN"
   * in the sub-menu and asked what it was supposed to export — the whole
   * edgeless? The command declines `'senior-menu'`, and since 2026-08-28 that
   * declaration is final: usage ranks membership INSIDE the nominated list, it
   * does not nominate.
   *
   * The import is the counter-example, and it is in the same test on purpose:
   * the PO decision of that day put `bpmn.importXml` in the nominated fifteen,
   * so ninety-nine imports DO seat it. The rule that has not moved is which of
   * the two facts decides — the declaration, never the usage.
   */
  test('exporting a hundred times never puts Export in the row', async () => {
    const exportCommand = getCommandsForSurface(
      edgeless.std,
      'bpmn',
      'catalogue'
    ).find(c => c.id === 'bpmn.exportXml')!;
    expect(exportCommand.surfaces).not.toContain('senior-menu');

    localStorage.setItem(
      COMMAND_USAGE_KEY,
      JSON.stringify({
        'bpmn.exportXml': { c: 100, t: Date.now() },
        'bpmn.importXml': { c: 99, t: Date.now() },
      })
    );
    menu.requestUpdate();
    await menu.updateComplete;
    await wait(0);

    const ids = menu.commands.map(command => command.id);
    expect(ids).not.toContain('bpmn.exportXml');
    // Nominated since 2026-08-28, so ninety-nine imports seat it — and it is
    // laid out where its author put it, last, not at the head because it was
    // used most.
    expect(ids).toContain('bpmn.importXml');
    expect(ids.at(-1)).toBe('bpmn.importXml');
    expect(menu.commands).toHaveLength(SENIOR_MENU_RANKED_SLOTS);
    expect(buttons()).toHaveLength(SENIOR_MENU_RANKED_SLOTS + 1);
  });

  test('the last button opens the catalogue on BPMN, in its sections', async () => {
    buttons().at(-1)!.click();
    await wait(0);
    await catalogueWidget()?.updateComplete;

    const panel = catalogueRoot()?.querySelector<HTMLElement>(
      '[data-testid="artefact-catalogue-panel"]'
    );
    expect(panel).not.toBeNull();
    expect(panel!.dataset.owner).toBe('bpmn');

    // The eight sections BPMN declares, in the order each is FIRST met — the
    // panel never sorts headers alphabetically. `swimlanes` sits fifth and not
    // last because the pool is one of the seven a user meets on a blank board,
    // and the section follows the earliest command filed under it;
    // `interchange` is last because the two directions of the `.bpmn` format —
    // and the SVG fallback that reads a picture of one — are what you do to a
    // process rather than what you draw one with. Eight sections still: the
    // third interchange row joined a section that already existed.
    const groups = Array.from(
      catalogueRoot()?.querySelectorAll<HTMLElement>(
        '[data-testid="artefact-catalogue-group"]'
      ) ?? []
    );
    expect(groups.map(group => group.dataset.category)).toEqual([
      'events',
      'activities',
      'gateways',
      'flows',
      'swimlanes',
      'data',
      'annotations',
      'interchange',
    ]);
    // …and every header reads as a phrase, not as a raw key: with no host
    // catalogue registered, `humanizeCategory` is what the panel falls back to.
    expect(groups[0].textContent).toContain('Events');
    expect(groups.at(-1)!.textContent).toContain('Interchange');

    // 23 rows, not 26: the panel filters on availability, and the two lane
    // gestures and the export all need a selected pool. Everything that can be
    // done from a blank board is listed — including BOTH IMPORTS, which are the
    // two entries here that are not things to draw. Each declares
    // `availability: 'editable'` with no `when`, and this document is editable.
    const entries = Array.from(
      catalogueRoot()?.querySelectorAll<HTMLElement>(
        '[data-testid="artefact-catalogue-entry"]'
      ) ?? []
    );
    expect(entries).toHaveLength(23);
    expect(entries.map(entry => entry.dataset.commandId)).toContain(
      'bpmn.importXml'
    );
    // …and the SVG fallback beside it, which is the tier distinction made
    // visible: neither import needs anything on the board, so the panel offers
    // both, each labelled with what it promises (`docs/adr/0012`, P2).
    expect(entries.map(entry => entry.dataset.commandId)).toContain(
      'bpmn.importSvg'
    );
    // The ones that are in the catalogue and NOT in the fourteen are reachable
    // here and nowhere else in the chrome — which is the whole promise.
    const ids = entries.map(entry => entry.dataset.commandId);
    expect(ids).toContain('bpmn.addTimerStartEvent');
    expect(ids).toContain('bpmn.addDataStore');
    expect(ids).toContain('bpmn.associationTool');
    expect(ids).toContain('bpmn.addGroup');
  });

  test('every new artefact command creates the node its kind means', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const created = new Map<string, string>();

    for (const descriptor of getCommandsForSurface(
      edgeless.std,
      'bpmn',
      'catalogue'
    )) {
      const element = descriptor.telemetry?.element ?? '';
      if (!element.startsWith('node:')) continue;
      runCommand(edgeless.std, descriptor, {
        surface: 'catalogue',
        source: 'toolbar:general',
      });
      created.set(descriptor.id, element.slice('node:'.length));
    }
    await wait();

    // Seventeen kinds, seventeen commands, seventeen elements — and each one
    // carries BOTH the kind that paints it and the role that says what it means.
    expect(created.size).toBe(17);
    const nodes = surface.getElementsByType(
      'bpmnNode'
    ) as BpmnNodeElementModel[];
    expect(nodes).toHaveLength(17);
    for (const node of nodes) {
      expect(node.role, node.kind).toBe(BPMN_ROLE_OF_KIND[node.kind]);
      // The unfilled ones: the three glyph-bodied artefacts, whose silhouette
      // the renderer draws, and the group, which is a lasso and must never
      // paint over what it is drawn around. Going through `createBpmnNode` is
      // what guarantees it; a hand-rolled creation site gets this wrong.
      const unfilled = ['dataObject', 'dataStore', 'textAnnotation', 'group'];
      expect(node.filled, node.kind).toBe(!unfilled.includes(node.kind));
    }
    expect(new Set(nodes.map(node => node.kind)).size).toBe(17);
  });

  test('the message-flow tool draws a dashed, role-stamped connector', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const commands = getCommandsForSurface(edgeless.std, 'bpmn', 'catalogue');
    const tool = commands.find(c => c.id === 'bpmn.messageFlowTool');
    expect(tool).toBeDefined();

    runCommand(edgeless.std, tool!, {
      surface: 'catalogue',
      source: 'toolbar:general',
    });
    await wait();

    // What the command actually does: it arms the native connector tool, and
    // the role travels in that tool's options (`ConnectorTool` writes
    // `role: this.activatedOption.role` onto every connector it creates, so an
    // edge drawn with this tool is BORN carrying it — the guarantee
    // `docs/adr/0010` asks for and the rules PR relies on).
    expect(edgeless.gfx.tool.currentToolName$.peek()).toBe('connector');

    // Below is the SHAPE of what that produces, assembled by hand: the look the
    // command armed the TOOL with, plus the role the tool would have written.
    // It checks the preset the command arms and that a connector so built binds
    // and routes — NOT `ConnectorTool`'s own write, which is that tool's
    // contract and is covered where the tool lives.
    //
    // The look is read off the tool options, not off `EditPropsStore`: a
    // framework flow arms its own style and never records it, or the next PLAIN
    // connector would come out dressed as a message flow (#144 M1).
    const from = surface.addElement({
      type: 'bpmnNode',
      kind: 'taskUser',
      role: BPMN_ROLE.taskUser,
      shapeType: 'rect',
      xywh: '[0,0,120,72]',
    });
    const to = surface.addElement({
      type: 'bpmnNode',
      kind: 'taskService',
      role: BPMN_ROLE.taskService,
      shapeType: 'rect',
      xywh: '[0,300,120,72]',
    });
    const armed = edgeless.gfx.tool.currentTool$.peek() as ConnectorTool;
    const flowId = surface.addElement({
      type: 'connector',
      mode: armed.activatedOption.mode,
      ...armed.activatedOption.style,
      role: BPMN_ROLE.messageFlow,
      source: { id: from, position: [0.5, 0.5] },
      target: { id: to, position: [0.5, 0.5] },
    });
    await wait(200);

    const flow = surface.getElementById(flowId) as ConnectorElementModel;
    expect(flow.role).toBe(BPMN_ROLE.messageFlow);
    expect(flow.strokeStyle).toBe(StrokeStyle.Dash);
    expect(flow.frontEndpointStyle).toBe(PointStyle.Circle);
    expect(flow.rearEndpointStyle).toBe(PointStyle.Arrow);
    expect(flow.path.length).toBeGreaterThan(0);
  });

  test('the association tool arms a headless line and no direction', async () => {
    const tool = getCommandsForSurface(edgeless.std, 'bpmn', 'catalogue').find(
      c => c.id === 'bpmn.associationTool'
    );
    expect(tool).toBeDefined();

    runCommand(edgeless.std, tool!, {
      surface: 'catalogue',
      source: 'toolbar:general',
    });
    await wait();

    // The look rides on the tool, never through `EditPropsStore` (#144 M1):
    // `connector-style-scope.spec.ts` owns the other half of that contract.
    const armed = edgeless.gfx.tool.currentTool$.peek() as ConnectorTool;
    const style = armed.activatedOption.style ?? {};
    expect(style.strokeStyle).toBe(StrokeStyle.Dash);
    // No head at either end: an association names no relation, so an arrowhead
    // would be the picture claiming a direction the role refuses to have.
    expect(style.frontEndpointStyle).toBe(PointStyle.None);
    expect(style.rearEndpointStyle).toBe(PointStyle.None);
  });
});

/**
 * The BPMN 2.0 XML export, on a REAL document.
 *
 * The unit suite owns the shape of the file — every assertion about namespaces,
 * nesting and the kind → element table lives there, on plain stubs. What only a
 * live editor can answer is whether the serializer reads the actual model: a
 * node's label is a `Y.Text` and not a string, a pool's bounds come off an
 * `xywh` the surface parsed, and a connector's routing is computed by the
 * manager rather than handed over. Those are the places a pure function tested
 * against hand-made stubs can be right about nothing.
 */
describe('the BPMN XML export, end to end', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  const parse = (xml: string) => {
    const parsed = new DOMParser().parseFromString(xml, 'application/xml');
    expect(parsed.querySelector('parsererror')).toBeNull();
    return parsed;
  };

  /** Elements by local name, walked by hand — see the unit spec on why. */
  const byName = (root: Document, local: string) => {
    const found: Element[] = [];
    const walk = (element: Element) => {
      if (element.localName === local) found.push(element);
      for (const child of Array.from(element.children)) walk(child);
    };
    if (root.documentElement) walk(root.documentElement);
    return found;
  };

  const childrenNamed = (element: Element, local: string) =>
    Array.from(element.children).filter(child => child.localName === local);

  test('serializes a drawn process, labels and routing included', async () => {
    const surface = getSurface(window.doc, window.editor).model;

    const poolId = surface.addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      name: 'Sales',
      xywh: '[0,0,600,400]',
      lanes: [
        { id: 'front', name: 'Front office', size: 1 },
        { id: 'back', name: 'Back office', size: 1 },
      ],
    });
    const pool = surface.getElementById(poolId) as BpmnPoolElementModel;

    // Two artefacts inside the pool, one per lane, each with a REAL label —
    // `text` is a `Y.Text`, which is the thing a hand-made stub never is. The
    // event wears its name the way the palette draws it (R38): a bare node, a
    // `bpmn:label` text under it, and a native group binding the two.
    const startId = surface.addElement({
      type: 'bpmnNode',
      kind: 'startEvent',
      role: BPMN_ROLE_OF_KIND.startEvent,
      shapeType: 'ellipse',
      xywh: '[100,60,56,56]',
    });
    const startLabelId = surface.addElement({
      type: 'text',
      role: BPMN_ROLE.label,
      text: 'Order received',
      xywh: '[68,122,120,26]',
    });
    const startGroupId = surface.addElement({
      type: 'group',
      children: { [startId]: true, [startLabelId]: true },
    });
    const taskId = surface.addElement({
      type: 'bpmnNode',
      kind: 'taskUser',
      role: BPMN_ROLE_OF_KIND.taskUser,
      shapeType: 'rect',
      text: 'Check the stock',
      xywh: '[300,260,120,72]',
    });
    const flowId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Orthogonal,
      role: BPMN_ROLE.sequenceFlow,
      source: { id: startId, position: [0.5, 0.5] },
      target: { id: taskId, position: [0.5, 0.5] },
    });
    // …and one plain rectangle, which is not a BPMN artefact and must not
    // become an unnamed task.
    surface.addElement({
      type: 'shape',
      shapeType: 'rect',
      xywh: '[0,0,10,10]',
    });

    // Let the connector manager route the flow: `absolutePath` is `@local()`,
    // computed while the board is on screen, and it is what the export prefers
    // to a straight line between two centres.
    await wait(200);
    const flow = surface.getElementById(flowId) as ConnectorElementModel;
    expect(flow.absolutePath.length).toBeGreaterThanOrEqual(2);

    const board = bpmnBoardOf(edgeless.std);
    expect(board.pools).toHaveLength(1);
    expect(board.nodes).toHaveLength(2);
    expect(board.connectors).toHaveLength(1);
    // The label is read through the GROUP, off the real models.
    expect(
      (surface.getElementById(startGroupId) as GroupElementModel).childIds
    ).toContain(startLabelId);
    expect(board.labels?.get(startId)).toBe('Order received');

    const doc = parse(exportBpmnXml(board, { name: 'Order to cash' }));

    // The label came off a `Y.Text` and reached the file as characters.
    expect(byName(doc, 'userTask').map(e => e.getAttribute('name'))).toEqual([
      'Check the stock',
    ]);
    expect(byName(doc, 'startEvent')[0].getAttribute('name')).toBe(
      'Order received'
    );
    // One `BPMNLabel`, the start event's: Labre writes the place of every
    // gravitating label it drew, so a reader puts the name back where it was
    // (ADR 0029, amendment of 2026-11-04). The task's name is inscribed and
    // gets none.
    expect(byName(doc, 'BPMNLabel')).toHaveLength(1);

    // The participant is the pool, and the lanes are the pool's.
    expect(byName(doc, 'participant')[0].getAttribute('name')).toBe('Sales');
    const lanes = byName(doc, 'lane');
    expect(lanes.map(l => l.getAttribute('name'))).toEqual([
      'Front office',
      'Back office',
    ]);

    // …and each artefact is referenced by the lane `bpmnLaneOf` puts it in.
    const start = surface.getElementById(startId) as BpmnNodeElementModel;
    const task = surface.getElementById(taskId) as BpmnNodeElementModel;
    expect(bpmnLaneOf(pool, start.elementBound)?.id).toBe('front');
    expect(bpmnLaneOf(pool, task.elementBound)?.id).toBe('back');
    const refs = lanes.map(lane =>
      childrenNamed(lane, 'flowNodeRef').map(child => child.textContent)
    );
    expect(refs[0]).toHaveLength(1);
    expect(refs[1]).toHaveLength(1);
    expect(refs[0][0]).not.toBe(refs[1][0]);

    // The routing the manager computed, not a straight line between centres.
    const edge = byName(doc, 'BPMNEdge')[0];
    expect(childrenNamed(edge, 'waypoint')).toHaveLength(
      flow.absolutePath.length
    );

    // The plain rectangle said nothing and is nowhere in the file.
    expect(byName(doc, 'task')).toHaveLength(0);
    // Five shapes: the participant, its TWO LANES, and the two artefacts. The
    // lanes were the gap the bpmn.io interop pass found — this count used to
    // read 3, which is the bug written down as a pin.
    expect(byName(doc, 'BPMNShape')).toHaveLength(5);
    const laneShapes = byName(doc, 'BPMNShape').filter(shape =>
      lanes.some(
        lane => lane.getAttribute('id') === shape.getAttribute('bpmnElement')
      )
    );
    expect(laneShapes).toHaveLength(2);
    for (const shape of laneShapes) {
      expect(shape.getAttribute('isHorizontal')).toBe('true');
      expect(childrenNamed(shape, 'Bounds')).toHaveLength(1);
    }
  });

  test('hostile and multi-line labels survive a REAL parser', async () => {
    // The unit suite asserts the escaped bytes, because happy-dom's DOMParser
    // decodes neither numeric character references nor `&apos;` in an attribute
    // value — it cannot tell a label that was lost from one that was kept. This
    // runs in chromium, where the round trip is the real thing.
    //
    // Two hazards in one board: the five reserved characters, and a newline in
    // an ATTRIBUTE, which XML 1.0 §3.3.3 turns into a space in every conformant
    // parser unless it was written as `&#10;`. Multi-line labels are ordinary
    // here — it is how a task fits in its box.
    const surface = getSurface(window.doc, window.editor).model;
    const hostile = 'Q&A <test> "quote" \'apos\'';
    const multiline = 'Check the\nstock';

    surface.addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      name: hostile,
      xywh: '[0,0,600,400]',
    });
    surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: BPMN_ROLE_OF_KIND.task,
      shapeType: 'rect',
      text: multiline,
      xywh: '[100,100,120,72]',
    });
    surface.addElement({
      type: 'bpmnNode',
      kind: 'textAnnotation',
      role: BPMN_ROLE_OF_KIND.textAnnotation,
      shapeType: 'rect',
      text: hostile,
      xywh: '[300,100,120,72]',
    });
    await wait();

    const doc = parse(exportBpmnXml(bpmnBoardOf(edgeless.std)));
    expect(byName(doc, 'participant')[0].getAttribute('name')).toBe(hostile);
    // The line break came back as a line break, not as a space.
    expect(byName(doc, 'task')[0].getAttribute('name')).toBe(multiline);
    expect(byName(doc, 'text')[0].textContent).toBe(hostile);
  });

  test('the command is offered on a selected pool and exports the board', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const poolId = surface.addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      xywh: '[0,0,600,400]',
    });
    surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: BPMN_ROLE_OF_KIND.task,
      shapeType: 'rect',
      xywh: '[100,100,120,72]',
    });
    await wait();

    const command = getRegisteredCommands(edgeless.std).find(
      c => c.id === 'bpmn.exportXml'
    );
    expect(command, 'bpmn.exportXml is not registered').toBeDefined();

    // Nothing selected: the entry withdraws rather than greying.
    edgeless.gfx.selection.clear();
    expect(command!.when?.(edgeless.std)).toBe(false);

    edgeless.gfx.selection.set({ elements: [poolId], editing: false });
    expect(command!.when?.(edgeless.std)).toBe(true);

    // And the WHOLE board is what it serializes — the selected pool decides
    // the filename and nothing else.
    const doc = parse(exportBpmnXml(bpmnBoardOf(edgeless.std)));
    expect(byName(doc, 'participant')).toHaveLength(1);
    expect(byName(doc, 'task')).toHaveLength(1);
  });
});

/**
 * The BPMN XML import, in a real browser.
 *
 * Two things can only be proved here. The first is the one the unit spec says
 * out loud it cannot do: happy-dom's `DOMParser` decodes neither numeric
 * character references nor `&apos;` in an attribute value, so a label that came
 * back mangled and a label that came back whole look identical to it. The
 * second is that the round trip survives the STORE — `Y.Text` labels, the
 * persisted `interchange` payload, `surface.addElement` minting ids of its own
 * — which no plain-object stub can stand in for.
 */
describe('the BPMN XML import, end to end', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  /**
   * What the caller of an importer owes, and it is one thing: the surface mints
   * its own ids, so a connector's endpoints arrive naming the SOURCE FILE's ids
   * and the caller rewrites them from the map the returned array already
   * contains (`docs/adr/0012`, D3).
   *
   * Written out longhand here until the command existed, because this IS the
   * command's body and a test that skipped it would be proving the round trip
   * of something nobody could call. The command exists now (`bpmn.importXml`),
   * so this calls the SHIPPED function: what chromium proves and what a user
   * reaches from the catalogue are the same code, which is the only arrangement
   * in which this test means anything.
   */
  const writeToSurface = (
    elements: readonly (Record<string, unknown> & { type: string })[]
  ) => materializeBpmnImport(edgeless.std, elements);

  test('a label that fights the format comes back whole through a real parser', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const hostile = 'Q&A <test> "quote" \'apos\'';
    const multiline = 'Check the\nstock';

    surface.addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      name: hostile,
      xywh: '[0,0,600,400]',
    });
    surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: BPMN_ROLE_OF_KIND.task,
      shapeType: 'rect',
      text: multiline,
      xywh: '[100,100,120,72]',
    });
    surface.addElement({
      type: 'bpmnNode',
      kind: 'textAnnotation',
      role: BPMN_ROLE_OF_KIND.textAnnotation,
      shapeType: 'rect',
      text: hostile,
      xywh: '[300,100,120,72]',
    });
    await wait();

    const { elements, report } = importBpmnXml(
      exportBpmnXml(bpmnBoardOf(edgeless.std))
    );

    const pool = elements.find(element => element.type === 'bpmnPool');
    expect(pool?.name).toBe(hostile);
    const nodes = elements.filter(element => element.type === 'bpmnNode');
    // The newline was written as `&#10;`, because XML 1.0 §3.3.3 turns a
    // literal one into a space in every conformant parser. Chromium is a
    // conformant parser, and this is the assertion happy-dom cannot make.
    expect(nodes.find(node => node.kind === 'task')?.text).toBe(multiline);
    expect(nodes.find(node => node.kind === 'textAnnotation')?.text).toBe(
      hostile
    );
    // A file this library wrote carries nothing foreign, whatever its labels.
    expect([report.carried, report.quarantined]).toEqual([0, 0]);
  });

  test('an imported board lands on the surface and exports back byte for byte', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const poolId = surface.addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      name: 'Sales',
      xywh: '[0,0,600,400]',
      lanes: [
        { id: 'front', name: 'Front office', size: 1 },
        { id: 'back', name: 'Back office', size: 3 },
      ],
    });
    // The event in the palette's form (R38): bare node, grouped label.
    const startId = surface.addElement({
      type: 'bpmnNode',
      kind: 'startEvent',
      role: BPMN_ROLE_OF_KIND.startEvent,
      shapeType: 'ellipse',
      xywh: '[100,40,56,56]',
    });
    const startLabelId = surface.addElement({
      type: 'text',
      role: BPMN_ROLE.label,
      text: 'Order received',
      xywh: '[68,102,120,26]',
    });
    const startGroupId = surface.addElement({
      type: 'group',
      children: { [startId]: true, [startLabelId]: true },
    });
    const taskId = surface.addElement({
      type: 'bpmnNode',
      kind: 'taskUser',
      role: BPMN_ROLE_OF_KIND.taskUser,
      shapeType: 'rect',
      text: 'Check the stock',
      xywh: '[300,260,120,72]',
    });
    const flowId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Orthogonal,
      role: BPMN_ROLE.sequenceFlow,
      source: { id: startId, position: [0.5, 0.5] },
      target: { id: taskId, position: [0.5, 0.5] },
    });
    await wait(200);

    const first = exportBpmnXml(bpmnBoardOf(edgeless.std), { name: 'Round' });
    expect(first).toContain('name="Order received"');

    // Everything the drawing was made of goes, and the FILE comes back as a
    // board — which is the import, run against a live store.
    for (const id of [
      flowId,
      startGroupId,
      poolId,
      startId,
      startLabelId,
      taskId,
    ]) {
      surface.deleteElement(id);
    }
    await wait();
    expect(bpmnBoardOf(edgeless.std).nodes).toHaveLength(0);

    const { elements, report } = importBpmnXml(first);
    writeToSurface(elements);
    await wait(200);

    const board = bpmnBoardOf(edgeless.std);
    expect(board.pools).toHaveLength(1);
    expect(board.nodes).toHaveLength(2);
    expect(board.connectors).toHaveLength(1);
    // The event came back bare, its name on a grouped label: the group's
    // children were rewritten from the reader's provisional names to the ids
    // the store minted, which is what lets the export read the name back.
    const start = board.nodes.find(node => node.kind === 'startEvent')!;
    expect(String(start.text ?? '')).toBe('');
    expect(board.labels?.get(start.id)).toBe('Order received');
    const group = start.group as GroupElementModel | null;
    expect(group).toBeInstanceOf(GroupElementModel);
    const label = group!.childElements.find(
      child => child instanceof TextElementModel
    ) as TextElementModel;
    expect(label.role).toBe(BPMN_ROLE.label);
    expect(label.text.toString()).toBe('Order received');
    // The payload went into the Y.Map through `addElement` and came back off a
    // real accessor, which is what makes the id below the FILE's rather than a
    // fresh one (`docs/adr/0012`, D2 and D3).
    expect(board.pools[0].interchange?.bpmn?.id).toBe(`Participant_${poolId}`);
    // The lanes kept their proportion: a weight is the band's drawn height, so
    // a one-to-three split is still one to three.
    const lanes = board.pools[0].lanes ?? [];
    expect(lanes.map(lane => lane.name)).toEqual([
      'Front office',
      'Back office',
    ]);
    expect(lanes[1].size / lanes[0].size).toBeCloseTo(3, 5);
    // A `Y.Text` label, written by the store and not by a stub.
    expect(String(board.nodes[1].text)).toBe('Check the stock');
    expect([report.carried, report.quarantined]).toEqual([0, 0]);

    // …and the file it writes now is the file it read, but for the flow's
    // waypoints. The flow above was drawn centre to centre, so the router left
    // the event at a 45° point on its circle and met the task's top off its
    // middle. The reader keeps the SIDE each end uses (#777) and pins it to
    // that side's midpoint, so the re-export leaves by the event's right
    // cardinal point and enters the task's top in the middle: the same sides,
    // the same single elbow, the coordinates a BPMN reader expects.
    const withoutWaypoints = (xml: string) =>
      xml.replace(/<di:waypoint [^>]*\/>/g, '');
    const second = exportBpmnXml(board, { name: 'Round' });
    expect(withoutWaypoints(second)).toBe(withoutWaypoints(first));
    expect(
      [...second.matchAll(/<di:waypoint x="([^"]+)" y="([^"]+)"/g)].map(
        ([, x, y]) => [Number(x), Number(y)]
      )
    ).toEqual([
      [156, 68],
      [360, 68],
      [360, 260],
    ]);

    // From there on the ADR's fixed point holds byte for byte, with a store, a
    // connector manager and a real parser in the loop: what a pinned board
    // writes, it reads back as the same pinned board.
    for (const model of [...surface.elementModels]) {
      surface.deleteElement(model.id);
    }
    await wait();
    writeToSurface(importBpmnXml(second).elements);
    await wait(200);
    expect(exportBpmnXml(bpmnBoardOf(edgeless.std), { name: 'Round' })).toBe(
      second
    );
  });

  /**
   * The COMMAND, as far as a browser test can drive it.
   *
   * The one step that cannot run here is the file dialog — no test drives an OS
   * picker — so what is proved is everything on either side of it: the entry is
   * registered and reachable with an empty selection, and the body it runs puts
   * a foreign file on a live surface. The dialog itself, and the two branches
   * around it, are `import-command.unit.spec.ts`'s.
   */
  test('the import is registered, needs no selection, and lands a foreign file', async () => {
    const command = getRegisteredCommands(edgeless.std).find(
      c => c.id === 'bpmn.importXml'
    );
    expect(command, 'bpmn.importXml is not registered').toBeDefined();
    // The mirror image of the export's guard: nothing selected is exactly when
    // this one is wanted, so there is no `when` to withdraw it. It still
    // declares a precondition, and it is the honest one — an import WRITES, so
    // a read-only document is one it cannot run on.
    edgeless.gfx.selection.clear();
    expect(command!.availability).toBe('editable');
    expect(command!.when).toBeUndefined();
    expect(isCommandAvailable(edgeless.std, command!)).toBe(true);

    // A file Labre did not write: a bare process (no participant), so the pool
    // is one the reader minted, and a boundary event it has no artefact for.
    const foreign = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn" exporter="bpmn-js" exporterVersion="17.0.0">
  <bpmn:process id="Process_1" isExecutable="false">
    <bpmn:startEvent id="Start_1" name="Order received" />
    <bpmn:task id="Task_1" name="Check the stock" />
    <bpmn:boundaryEvent id="Boundary_1" attachedToRef="Task_1" />
    <bpmn:sequenceFlow id="Flow_1" sourceRef="Start_1" targetRef="Task_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_1">
    <bpmndi:BPMNPlane id="Plane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="Shape_Start" bpmnElement="Start_1"><dc:Bounds x="100" y="100" width="36" height="36" /></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_Task" bpmnElement="Task_1"><dc:Bounds x="200" y="80" width="100" height="80" /></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Edge_1" bpmnElement="Flow_1"><di:waypoint x="136" y="118" /><di:waypoint x="200" y="118" /></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
`;

    const { elements, report } = importBpmnXml(foreign);
    const created = materializeBpmnImport(edgeless.std, elements);
    await wait(200);

    const board = bpmnBoardOf(edgeless.std);
    // The minted pool (D6), the two flow objects, and the arrow between them.
    expect(board.pools).toHaveLength(1);
    expect(board.nodes.map(node => node.kind)).toEqual(['startEvent', 'task']);
    expect(board.connectors).toHaveLength(1);
    // The event's name gravitated (R38): a `bpmn:label` text centred under the
    // 36-unit circle the file drew, grouped with it; the task kept its own.
    const start = board.nodes[0];
    expect(board.labels?.get(start.id)).toBe('Order received');
    const group = start.group as GroupElementModel;
    expect(group).toBeInstanceOf(GroupElementModel);
    expect(created).toContain(group.id);
    const label = group.childElements.find(
      child => child instanceof TextElementModel
    ) as TextElementModel;
    expect(label.role).toBe(BPMN_ROLE.label);
    expect(label.elementBound.center[0]).toBeCloseTo(
      start.elementBound.center[0],
      5
    );
    expect(label.elementBound.y).toBeGreaterThan(start.elementBound.maxY);
    expect(String(board.nodes[1].text)).toBe('Check the stock');

    // The endpoints are SURFACE ids — the file said `Start_1` and `Task_1`, and
    // what the connector manager has to be able to resolve is what the store
    // minted. This is the assertion no plain-object stub can make: the
    // connector's `source` came back off a real accessor over a `Y.Map`.
    const flow = board.connectors[0];
    expect(created).toContain(flow.source?.id);
    expect(flow.target?.id).toBe(
      board.nodes.find(node => node.kind === 'task')?.id
    );
    // …and the boundary event Labre cannot draw is in the DOCUMENT, on the
    // pool, read back through the persisted `interchange` field.
    expect(JSON.stringify(board.pools[0].interchange)).toContain(
      'boundaryEvent'
    );
    expect(report.carried).toBeGreaterThan(0);

    // The report surface, on a host that injected no notification service —
    // which is this playground, and every standalone embedding of the library.
    // It degrades to silence rather than throwing: the elements are on the
    // surface either way.
    expect(() => reportBpmnImport(edgeless.std, report)).not.toThrow();
  });

  /**
   * ONE undo step for the whole file, asserted as a user would feel it.
   *
   * The unit spec pins `captureSync` being called twice, which is the mechanism
   * and not the promise. What a user cares about is that the file they just
   * regretted goes in one keystroke — and that is a property of the store's
   * undo manager, not of a spy, so it can only be proved here.
   */
  test('the whole imported file leaves in one undo', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    // Something drawn BEFORE the import, so "one step" is distinguishable from
    // "undo everything": this must survive.
    const before = surface.addElement({
      type: 'bpmnNode',
      kind: 'task',
      role: BPMN_ROLE_OF_KIND.task,
      shapeType: 'rect',
      text: 'Drawn by hand',
      xywh: '[900,900,120,72]',
    });
    await wait(200);

    const { elements } = importBpmnXml(
      exportBpmnXml(bpmnBoardOf(edgeless.std), { name: 'Round' })
    );
    window.doc.captureSync();
    const created = materializeBpmnImport(edgeless.std, elements);
    window.doc.captureSync();
    await wait(200);
    expect(created.length).toBeGreaterThan(1);

    window.doc.undo();
    await wait(200);

    for (const id of created) {
      expect(surface.getElementById(id), id).toBeNull();
    }
    // …and exactly one step: what was on the board before is still there.
    expect(surface.getElementById(before)).not.toBeNull();
  });
});

/**
 * Morphing a node into a NEARBY kind, end to end.
 *
 * The unit suites own the two halves: when the generic dropdown stands up
 * (surface) and what BPMN's own families and patches say (gfx/bpmn). What only
 * a real editor can answer is what a user actually notices — that the box does
 * not move, that the sequence flow attached to the node survives, that the
 * words survive, that the border of a call activity really does thicken, and
 * that one ctrl+z puts the artefact back.
 */
describe('morphing a BPMN node into a nearby kind', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    return cleanup;
  });

  /** Draw one artefact through the registered command, as the sub-menu does. */
  const draw = async (commandId: string) => {
    const command = getRegisteredCommands(edgeless.std).find(
      c => c.id === commandId
    );
    expect(command, commandId).toBeDefined();
    runCommand(edgeless.std, command!, {
      surface: 'senior-menu',
      source: 'toolbar:general',
    });
    await wait();

    const surface = getSurface(window.doc, window.editor).model;
    const nodes = surface.elementModels.filter(
      model => model.type === 'bpmnNode'
    ) as BpmnNodeElementModel[];
    return nodes[nodes.length - 1];
  };

  /**
   * The toolbar context a click would carry.
   *
   * The registry's two signals are set here rather than waited for: they are
   * what the toolbar widget writes when the selection changes, and driving them
   * directly keeps this spec about the MORPH instead of about the widget's
   * render timing. The canvas selection is set too, so the document and the
   * context agree about what is selected.
   */
  const select = (...nodes: BpmnNodeElementModel[]) => {
    edgeless.gfx.selection.set({
      elements: nodes.map(node => node.id),
      editing: false,
    });
    const registry = edgeless.std.get(ToolbarRegistryIdentifier);
    registry.flavour$.value = 'affine:surface:bpmnNode';
    registry.elementsMap$.value = new Map([['affine:surface:bpmnNode', nodes]]);
    return new ToolbarContext(edgeless.std);
  };

  /**
   * The same selection, made the way the real toolbar makes it.
   *
   * `select` above writes the registry's two signals itself, which is
   * deterministic and keeps most of these cases about the MORPH. This one goes
   * through the widget's own `updateWithSurface` — the method the selection
   * subscription calls — so that the flavour those tests hand-write is proved
   * to be the flavour the editor actually derives for a bpmn node. Without it,
   * every case here would still pass against a module registered on a key the
   * toolbar never asks for.
   */
  const selectThroughWidget = (...nodes: BpmnNodeElementModel[]) => {
    edgeless.gfx.selection.set({
      elements: nodes.map(node => node.id),
      editing: false,
    });
    const widget = edgeless.widgetComponents[
      AFFINE_TOOLBAR_WIDGET
    ] as AffineToolbarWidget;
    expect(widget).toBeDefined();

    const ctx = new ToolbarContext(edgeless.std);
    widget.updateWithSurface(
      ctx,
      true,
      nodes.map(node => node.id)
    );
    return ctx;
  };

  test('the entry is registered on the node flavour', () => {
    const registry = edgeless.std.get(ToolbarRegistryIdentifier);
    // The BARE `affine:surface:bpmnNode` key is the node's own shape-derived
    // toolbar (colour, text), always on; the morph is an ADDITION to that row,
    // registered under its owner so the two cannot claim one DI variant. The
    // bare key must therefore NOT be where the morph is looked for.
    const own = registry.getModuleBy('affine:surface:bpmnNode');
    expect(own).toBeTruthy();
    expect(own?.actions.map(action => action.id)).not.toContain('e.morph.bpmn');

    const row = registry.modulesFor('affine:surface:bpmnNode');
    const morph = row.find(
      module =>
        module.id.variant ===
        toolbarModuleKey('affine:surface:bpmnNode', 'bpmn-morph')
    );
    // Scoped by the declaring framework: one flavour may carry several morph
    // modules, and `renderToolbar` merges a row's actions BY ID.
    expect(morph?.config.actions.map(action => action.id)).toContain(
      'e.morph.bpmn'
    );

    // A named event is a group (R38): its morph rides the group's row.
    const groupRow = registry.modulesFor('custom:affine:surface:group');
    expect(
      groupRow.some(
        module =>
          module.id.variant ===
          toolbarModuleKey('custom:affine:surface:group', 'bpmn-morph')
      )
    ).toBe(true);
  });

  test('a task becomes a user task and keeps its box, its words and its wire', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const task = await draw('bpmn.addTask');
    const end = await draw('bpmn.addEndEvent');

    const connectorId = surface.addElement({
      type: 'connector',
      mode: ConnectorMode.Orthogonal,
      role: BPMN_ROLE.sequenceFlow,
      source: { id: task.id, position: [0.5, 0.5] },
      target: { id: end.id, position: [0.5, 0.5] },
    });
    await wait(200);

    const xywh = task.xywh;
    const text = task.text?.toString();
    expect(task.kind).toBe('task');
    expect(text).toBe('Task');

    applyMorph(select(task), BPMN_MORPH_SPEC, 'taskUser');
    await wait(200);

    // What changed: the two props that say what this artefact IS.
    expect(task.kind).toBe('taskUser');
    expect(task.role).toBe(BPMN_ROLE.taskUser);
    // …and nothing else a user could point at. Same element, same id.
    expect(task.xywh).toBe(xywh);
    expect(task.text?.toString()).toBe(text);
    expect(surface.getElementById(task.id)).toBe(task);

    const connector = surface.getElementById(
      connectorId
    ) as ConnectorElementModel;
    expect(connector.source.id).toBe(task.id);
    expect(connector.path.length).toBeGreaterThan(0);
  });

  test('a sub-process becomes a call activity, and the border says so', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const node = await draw('bpmn.addSubProcess');
    const before = node.strokeWidth;

    // Put the key on the element FIRST, so the clearField path has something to
    // clear. No BPMN preset but the group's writes `textVerticalAlign`, and the
    // group is in no family — so without seeding it here the assertion below
    // would pass against a `clearField` that was never called at all.
    surface.updateElement(node.id, { textVerticalAlign: 'top' });
    await wait();
    expect(node.yMap.has('textVerticalAlign')).toBe(true);

    applyMorph(selectThroughWidget(node), BPMN_MORPH_SPEC, 'callActivity');
    await wait(200);

    expect(node.kind).toBe('callActivity');
    expect(node.role).toBe(BPMN_ROLE.callActivity);
    // The hazard, on a live document: the thick border IS the distinction
    // between these two, and a `{kind, role}` patch would have left the node
    // looking exactly like the sub-process it no longer is.
    expect(node.strokeWidth).not.toBe(before);
    expect(node.strokeWidth).toBe(bpmnMorphProps('callActivity').strokeWidth);
    // …and the key the target's preset does not write is GONE from the Y.Map,
    // rather than left silently in force from whatever wrote it.
    expect(node.yMap.has('textVerticalAlign')).toBe(false);
  });

  test('the dropdown draws the whole family, in order, with the current one lit', async () => {
    const node = await draw('bpmn.addTask');
    const ctx = selectThroughWidget(node);

    const config = morphToolbarConfig(BPMN_MORPH_SPEC);
    const action = config.actions[0] as {
      content: (ctx: ToolbarContext) => TemplateResult | null;
    };
    const template = action.content(ctx);
    expect(template).not.toBeNull();

    // Rendered for real: `when` and the patch are covered by the unit suites,
    // and a `content` that returned `null` would satisfy every one of them.
    const host = document.createElement('div');
    document.body.append(host);
    try {
      render(template, host);
      await wait();

      const options = Array.from(
        host.querySelectorAll('[data-testid="element-morph-option"]')
      );
      // The activity family, in declaration order — which is menu order.
      expect(options.map(el => el.getAttribute('data-value'))).toEqual([
        'task',
        'taskUser',
        'taskService',
      ]);
      expect(options.map(el => el.getAttribute('aria-label'))).toEqual([
        'Task',
        'User task',
        'Service task',
      ]);
      // Exactly one is lit, and it is what the selection currently is.
      const active = options.filter(
        el => (el as HTMLElement & { active?: boolean }).active
      );
      expect(active).toHaveLength(1);
      expect(active[0].getAttribute('data-value')).toBe('task');

      // …and clicking one is the gesture: same element, new kind.
      (
        options.find(el => el.getAttribute('data-value') === 'taskService') as
          | HTMLElement
          | undefined
      )?.click();
      await wait(200);
      expect(node.kind).toBe('taskService');
    } finally {
      host.remove();
    }
  });

  test('one undo puts the artefact back', async () => {
    const node = await draw('bpmn.addTask');
    window.doc.captureSync();

    applyMorph(select(node), BPMN_MORPH_SPEC, 'taskService');
    await wait(200);
    expect(node.kind).toBe('taskService');

    window.doc.undo();
    await wait(200);

    expect(node.kind).toBe('task');
    expect(node.role).toBe(BPMN_ROLE.task);
  });

  test('an artefact with nothing to become is offered nothing', async () => {
    const group = await draw('bpmn.addGroup');
    const ctx = select(group);
    const config = morphToolbarConfig(BPMN_MORPH_SPEC);

    // A group is a lasso somebody drew round part of the process; there is no
    // more precise version of it, so the dropdown never appears.
    expect(
      typeof config.when === 'function' ? config.when(ctx) : config.when
    ).toBe(false);
  });
});

/**
 * The pool's Legend button, in a real editor.
 *
 * The unit suite owns the SUBSCRIPTION — which command declares which row, what
 * each swatch is made of, and the one telemetry payload. What only a mounted
 * editor can answer is what the user actually gets: that a real click on a real
 * toolbar button draws a box naming the artefacts this process uses AND NOTHING
 * ELSE, that nothing it drew carries a role (so no rule counts it and a second
 * click documents the same board), and that the `.bpmn` file still holds the
 * process rather than a picture of its own key.
 *
 * The viewport helpers and the composed click come from
 * `wardley-competition.spec.ts`, where the pattern for clicking a
 * contextual-toolbar entry through the widget's shadow DOM was written.
 */
describe('the pool’s Legend button draws what the process actually uses', () => {
  let edgeless!: EdgelessRootBlockComponent;

  /** Native-shaped click: composed, so it crosses the widget's shadow boundary. */
  const clickElement = (element: Element) => {
    const rect = element.getBoundingClientRect();
    const init = {
      bubbles: true,
      composed: true,
      cancelable: true,
      clientX: rect.x + rect.width / 2,
      clientY: rect.y + rect.height / 2,
      pointerId: 1,
      isPrimary: true,
    };
    element.dispatchEvent(new PointerEvent('pointerdown', init));
    element.dispatchEvent(new PointerEvent('pointerup', init));
    element.dispatchEvent(new MouseEvent('click', init));
  };

  /**
   * The viewport persists in storage between specs, and a board drawn off
   * screen never gets a toolbar. See `wardley-validation-bubble.spec.ts`.
   */
  const VIEWPORT_STORAGE_KEY = 'blocksuite:doc:home:edgelessViewport';
  const forgetStoredViewport = () => {
    localStorage.removeItem(VIEWPORT_STORAGE_KEY);
    sessionStorage.removeItem(VIEWPORT_STORAGE_KEY);
  };

  beforeEach(async () => {
    forgetStoredViewport();
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    edgeless.std.event.active = true;
    return () => {
      cleanup();
      forgetStoredViewport();
    };
  });

  const surfaceModel = () => getSurface(window.doc, window.editor).model;

  const settle = async () => {
    await wait(250);
    await edgeless.updateComplete;
    await wait(0);
  };

  const toolbarQuery = (selector: string) =>
    (
      edgeless.widgetComponents[AFFINE_TOOLBAR_WIDGET] as
        | { toolbar?: HTMLElement }
        | undefined
    )?.toolbar?.querySelector(selector) ?? null;

  /** Select the pool and click the real button. */
  const generateLegend = async (poolId: string) => {
    edgeless.gfx.selection.set({ elements: [poolId], editing: false });
    await settle();
    const button = toolbarQuery('[data-toolbar-action-id="c.legend"]');
    expect(button, 'the Legend button on a selected pool').not.toBeNull();
    clickElement(button!);
    await settle();
  };

  /** The legend boxes on the surface, oldest first. */
  const legends = () =>
    surfaceModel().elementModels.filter(
      (model): model is GroupElementModel =>
        model instanceof GroupElementModel && model.group === null
    );

  const wordsOf = (legend: GroupElementModel) =>
    legend.childElements
      .filter(
        (child): child is TextElementModel => child instanceof TextElementModel
      )
      .map(child => child.text.toString());

  /** A pool with a start, a user task, an exclusive gateway, an end, two flows. */
  const drawProcess = () => {
    const surface = surfaceModel();
    const poolId = surface.addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      xywh: '[0,0,900,700]',
    });
    // Placed BY HAND rather than through the creation command: a gesture
    // centres its artefact on the VIEWPORT, and an artefact outside the pool's
    // perimeter is not part of the process the legend describes. Built from
    // `bpmnNodeProps` and never from a literal, so this breaks the day the
    // preset changes.
    const mk = (kind: BpmnNodeKind, xywh: string) =>
      surface.addElement(bpmnNodeProps(kind, { xywh }));
    const start = mk('startEvent', '[60,100,56,56]');
    const task = mk('taskUser', '[200,100,120,72]');
    const xor = mk('gatewayExclusive', '[400,100,72,72]');
    const end = mk('endEvent', '[560,100,56,56]');
    for (const [from, to] of [
      [start, task],
      [xor, end],
    ] as const) {
      surface.addElement({
        type: 'connector',
        role: BPMN_ROLE.sequenceFlow,
        mode: ConnectorMode.Orthogonal,
        source: { id: from, position: [0.5, 0.5] },
        target: { id: to, position: [0.5, 0.5] },
      });
    }
    return poolId;
  };

  test('five rows, the sections they belong to, and no role on any of them', async () => {
    const poolId = drawProcess();
    await settle();
    await generateLegend(poolId);

    const legend = legends()[0];
    expect(legend, 'the legend group').toBeTruthy();

    // Sections in the order BPMN declares them, not in the order this board
    // happens to fill them: "Activities" is second because `bpmn.addTask` is
    // declared third, even though the row that fills it is the user task's,
    // declared after the gateway and the sequence flow.
    expect(wordsOf(legend)).toEqual([
      'Legend',
      'Events',
      'Start event',
      'End event',
      'Activities',
      'User task',
      'Gateways',
      'Exclusive gateway',
      'Flows',
      'Sequence flow',
    ]);

    // The absences are the stronger half: nothing that is not on the board.
    // "Task" above all — a user task IS a `bpmn:task`, and only the row's
    // `exact` keeps the legend from naming a bare rectangle nobody drew.
    for (const absent of [
      'Task',
      'Message flow',
      'Association',
      'Data object',
      'Data',
      'Pool',
      'Swimlanes',
    ]) {
      expect(wordsOf(legend), absent).not.toContain(absent);
    }

    // A legend documents the process, it is not part of it: nothing it drew is
    // roled, so none of the 21 rules counts a phantom artefact — starting with
    // `bpmn.single-blank-start`, which a second start event would trip.
    for (const child of legend.childElements) {
      expect(child.role, child.id).toBeUndefined();
    }

    // …and the measurable corollary: regenerating describes the same board —
    // in the SAME box, since a second press replaces the pool's legend rather
    // than stacking a second one on it (issue #391, ADR 0026's 2026-09-23
    // amendment). The first group is gone afterwards, so what it drew is read
    // before the second press and not through the dead model.
    const drawn = legend.childElements.length;
    await generateLegend(poolId);

    expect(legends()).toHaveLength(1);
    const second = legends()[0];
    expect(second).not.toBe(legend);
    expect(second.childElements.length).toBe(drawn);
  });

  test('an empty pool gets the box and not one row', async () => {
    const poolId = surfaceModel().addElement({
      type: 'bpmnPool',
      role: BPMN_ROLE.pool,
      xywh: '[0,0,900,700]',
    });
    await settle();
    await generateLegend(poolId);

    expect(wordsOf(legends()[0])).toEqual(['Legend']);
  });

  test('the .bpmn file still holds the process, not a picture of its key', async () => {
    const poolId = drawProcess();
    await settle();
    await generateLegend(poolId);

    const xml = new DOMParser().parseFromString(
      exportBpmnXml(bpmnBoardOf(edgeless.std)),
      'application/xml'
    );
    expect(xml.querySelector('parsererror')).toBeNull();
    const count = (local: string) => {
      let found = 0;
      const walk = (element: Element) => {
        if (element.localName === local) found++;
        for (const child of Array.from(element.children)) walk(child);
      };
      if (xml.documentElement) walk(xml.documentElement);
      return found;
    };

    // The legend put five more `bpmnNode`s on the surface, inside the pool, each
    // with a valid `kind`. None is in the file, because the exporter filters by
    // ROLE: without that this would read two start events, two user tasks and
    // so on, and the bpmn.io round trip would come back full of ghosts.
    expect({
      startEvent: count('startEvent'),
      userTask: count('userTask'),
      exclusiveGateway: count('exclusiveGateway'),
      endEvent: count('endEvent'),
      sequenceFlow: count('sequenceFlow'),
      participant: count('participant'),
    }).toEqual({
      startEvent: 1,
      userTask: 1,
      exclusiveGateway: 1,
      endEvent: 1,
      sequenceFlow: 2,
      participant: 1,
    });
  });
});
