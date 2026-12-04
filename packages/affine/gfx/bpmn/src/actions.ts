import {
  backgroundInstanceZones,
  backgroundPlot,
  DefaultTool,
  EdgelessCRUDIdentifier,
  generateElementId,
  type InterchangeReport,
  materializeInterchangeImport,
  reportInterchangeImport,
  runInterchangeImportFile,
  type SerializedElementProps,
} from '@labre/affine-block-surface';
import { ConnectorTool } from '@labre/affine-gfx-connector';
import { createGroupCommand } from '@labre/affine-gfx-group';
import {
  type BpmnLane,
  type BpmnNodeKind,
  BpmnPoolElementModel,
  ConnectorElementModel,
  ConnectorMode,
} from '@labre/affine-model';
import {
  NotificationProvider,
  translateKey,
} from '@labre/affine-shared/services';
import { downloadBlob } from '@labre/affine-shared/utils';
import { Bound } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import {
  type GfxController,
  GfxControllerIdentifier,
  GfxGroupLikeElementModel,
} from '@labre/std/gfx';

import { BPMN_POOL_BACKGROUND } from './background.js';

import {
  BPMN_EDGE_STYLE,
  LANE_NAME_FALLBACK,
  LANE_NAME_KEY,
  NODE_LABEL,
  nodeLabelKey,
  NODE_SIZE,
  POOL_NAME_FALLBACK,
  POOL_NAME_KEY,
  POOL_REF_HEIGHT,
  POOL_REF_WIDTH,
} from './consts';
import {
  BPMN_FORMAT_ID,
  type BpmnExportBoard,
  exportBpmnXmlWithWarnings,
} from './export.js';
import { bpmnLaneOf } from './facts.js';
import {
  BPMN_SVG_IMPORT,
  BPMN_XML_EXPORT,
  BPMN_XML_FORMAT,
  BPMN_XML_IMPORT,
  bpmnBoardFrom,
  bpmnSafeFilename,
} from './interchange.js';
import { BPMN_ROLE } from './roles';
import { bpmnNodeElements, bpmnPoolElement } from './toolbox.js';

/**
 * Standalone creation/activation actions for the BPMN toolbox — lifted out of
 * `toolbar/bpmn-menu.ts` by PF3 so the menu becomes a pure renderer over the
 * command registry. Telemetry is emitted once, by `runCommand`.
 */

const gfxOf = (std: BlockStdScope) => std.get(GfxControllerIdentifier);

function finish(gfx: GfxController, id: string) {
  gfx.doc.captureSync();
  gfx.tool.setTool(DefaultTool);
  gfx.selection.set({ elements: [id], editing: false });
  // Keep the palette open (native sub-menu behaviour).
}

/**
 * Group elements; returns the group id, or the first id if grouping failed —
 * the same fallback as Wardley's helper, so a failed group still leaves the
 * symbol selected rather than nothing.
 */
function group(gfx: GfxController, ids: string[]) {
  const [, result] = gfx.std.command.exec(createGroupCommand, {
    elements: ids,
  });
  return result.groupId || ids[0];
}

/**
 * Create a flow-object node (native shape) centred on the viewport.
 *
 * An inscribed kind (activities, annotation, group) carries its name as the
 * shape's own inner text. An external kind (events, gateways, data shapes)
 * is born WITHOUT inner text and gets a gravitating label instead: a free
 * `bpmn:label` text centred under the symbol, grouped with it through the
 * native group command — exactly Wardley's `createWardleyNode` (R38). The
 * group is what makes the pair move as one; the role is what tells the name
 * from a note typed beside the process.
 */
export function createBpmnNode(std: BlockStdScope, kind: BpmnNodeKind) {
  const gfx = gfxOf(std);
  const surface = gfx.surface;
  if (!surface) return;

  const { w, h } = NODE_SIZE[kind];
  const { centerX: cx, centerY: cy } = gfx.viewport;
  // The elements come from the ONE assembly a host with no editor also calls
  // (`toolbox.ts`, `docs/adr/0045`), on the presets the importer reads too
  // (`presets.ts`): a task drawn here, one read from a `.bpmn` file and one a
  // host places are one element type in the document, down to the stroke
  // width. What only an editor has stays here: the viewport centre, and the
  // caption translated HERE and once (`nodeLabelKey`, and #183 on why a French
  // board should not start in English).
  const elements = bpmnNodeElements(
    kind,
    { x: cx - w / 2, y: cy - h / 2 },
    { name: translateKey(std, nodeLabelKey(kind), NODE_LABEL[kind]) }
  );
  const minted = new Map<string, string>();
  for (const { id: local, ...props } of elements) {
    if (props.type === 'group') {
      // Through the native group command and not `addElement`: the group's
      // seed title is numbered against the groups already on the board, and
      // its user layer is its highest member's (ADR 0031) — both the editor's.
      const children = Object.keys(props.children as Record<string, true>);
      finish(
        gfx,
        group(
          gfx,
          children.map(child => minted.get(child) ?? child)
        )
      );
      return;
    }
    minted.set(local as string, surface.addElement(props));
  }
  const id = minted.get(`${kind}:node`);
  if (id) finish(gfx, id);
}

/** Create a pool (background container) centred on the viewport. */
export function createBpmnPool(std: BlockStdScope) {
  const gfx = gfxOf(std);
  const surface = gfx.surface;
  if (!surface) return;

  const { centerX: cx, centerY: cy } = gfx.viewport;
  // What a pool IS lives in one place (`bpmnPoolElement`, `toolbox.ts`, over
  // `bpmnPoolProps`), beside what a node is and for the same reason: the
  // shipped cards and a host build their participants from it too, so a pool
  // laid out by a template, one a host places and one dropped from the toolbox
  // cannot say different things. The gesture owns the centre and nothing else.
  //
  // The NAME is the one exception, and it is written HERE rather than left to
  // the model's default (`BpmnPoolElementModel.name = 'Pool'`, a red-zone
  // field: a document created before this key existed keeps its literal
  // 'Pool' verbatim). Resolved at placement and never again — content from
  // the moment it lands, exactly like a node's caption.
  const { id: _local, ...props } = bpmnPoolElement(
    { x: cx - POOL_REF_WIDTH / 2, y: cy - POOL_REF_HEIGHT / 2 },
    { name: translateKey(std, POOL_NAME_KEY, POOL_NAME_FALLBACK) }
  );
  finish(gfx, surface.addElement(props));
}

/**
 * Arm the native connector tool, pre-styled for a BPMN sequence flow:
 * orthogonal, solid, with a filled triangle head. The user then draws from
 * one node to another, attaching at the anchor of each outline they pick (a
 * gateway's corners, an activity's side midpoints, an event's cardinal points;
 * `BPMN_CENTRE_ANCHORED`).
 */
export function activateBpmnSequenceFlow(std: BlockStdScope) {
  gfxOf(std).tool.setTool(ConnectorTool, {
    mode: ConnectorMode.Orthogonal,
    // A TYPED edge (`docs/adr/0010`): the arrow the user is about to draw says
    // "is followed by", so its source is what happens first. The tool carries
    // the role so the connector is born with it rather than acquiring one
    // afterwards.
    role: BPMN_ROLE.sequenceFlow,
    // The flow's look rides on the activation, never through the last-props
    // store: the plain connector tool must keep the user's own style (#144 M1).
    // What the look IS lives in one table, because the legend pictures the same
    // line and two spellings of it would drift (see {@link BPMN_EDGE_STYLE}).
    style: BPMN_EDGE_STYLE.sequenceFlow,
  });
  // Keep the palette open (native sub-menu behaviour).
}

/**
 * Arm the native connector tool, pre-styled for a BPMN message flow:
 * orthogonal, DASHED, an open circle where the message leaves and an open
 * arrowhead where it lands.
 *
 * ## The two endpoint styles, and why these two
 *
 * The spec's message flow starts on a small hollow circle and ends on a hollow
 * (line-drawn) arrowhead — never the solid triangle the sequence flow uses,
 * which is the whole visual difference between "then this happens" and "and
 * this is what I told them". `PointStyle` offers `Circle` and `Arrow`, and they
 * are exactly those two shapes: `Arrow` is drawn as an unfilled V
 * (`renderRoundedPolygon(…, false)`), against `Triangle`'s filled one. The only
 * deviation is that `Circle` is painted with the connector's `fillColor` rather
 * than left transparent — the shape, the size and the position are the spec's.
 */
export function activateBpmnMessageFlow(std: BlockStdScope) {
  gfxOf(std).tool.setTool(ConnectorTool, {
    mode: ConnectorMode.Orthogonal,
    // A TYPED edge (`docs/adr/0010`), and the role its vocabulary already
    // declared with the verb "sends a message to": the source is the
    // participant that sends, the target the one that receives.
    role: BPMN_ROLE.messageFlow,
    // The flow's look rides on the activation, never through the last-props
    // store: the plain connector tool must keep the user's own style (#144 M1).
    style: BPMN_EDGE_STYLE.messageFlow,
  });
  // Keep the palette open (native sub-menu behaviour).
}

/**
 * Arm the native connector tool, pre-styled for a BPMN association: dashed, and
 * with NO endpoint marker at either end.
 *
 * The missing arrowheads are the point, not an omission. An association names
 * no relation — `bpmn:association` is the one edge role in this vocabulary
 * declared without a `direction` block — so "this note is about that task"
 * reads identically from either end, and an arrowhead would be the picture
 * claiming a direction the role explicitly refuses to have. See the role's own
 * doc comment in `./roles.ts`.
 *
 * On the dash (there is no dotted stroke to ask for) see
 * {@link ASSOCIATION_STROKE}'s neighbours in `./consts.ts`.
 */
export function activateBpmnAssociation(std: BlockStdScope) {
  gfxOf(std).tool.setTool(ConnectorTool, {
    mode: ConnectorMode.Orthogonal,
    role: BPMN_ROLE.association,
    // The association's look rides on the activation, never through the
    // last-props store: the plain connector tool must keep the user's own
    // style (#144 M1).
    style: BPMN_EDGE_STYLE.association,
  });
  // Keep the palette open (native sub-menu behaviour).
}

/* ── Lanes (couloirs) ─────────────────────────────────────────────────── */

/**
 * The lanes a pool carries, as an array that is safe to read.
 *
 * The value comes out of a Y.Map, so it is whatever a peer wrote: a client that
 * got it wrong must not break the gesture on this one. Same defensive read the
 * validation engine does on `validationExceptions`, for the same reason.
 */
export function bpmnLanesOf(model: BpmnPoolElementModel): readonly BpmnLane[] {
  const stored = model.lanes;
  return Array.isArray(stored) ? stored : [];
}

/**
 * The pools a lane gesture acts on: every pool of the current selection that is
 * not locked.
 *
 * EVERY one, not the single one — `some`, not `every`, in the same spirit as
 * the typed-edge inversion (`docs/adr/0010` M3): lassoing two pools used to be
 * a way to lose an affordance, and a gesture that says what it did on each of
 * them beats an entry that vanishes. With one pool selected — the ordinary
 * case, and the only one the toolbar offers — it is exactly "the selected pool".
 */
export function bpmnPoolsForLaneEdit(
  std: BlockStdScope
): BpmnPoolElementModel[] {
  if (std.store.readonly) return [];
  return gfxOf(std)
    .selection.selectedElements.filter(
      (model): model is BpmnPoolElementModel =>
        model instanceof BpmnPoolElementModel
    )
    .filter(model => !model.isLocked());
}

/**
 * Write a pool's lane list back, or REMOVE the prop when there is none left.
 *
 * The second half is what keeps the "nothing is written until the first lane"
 * promise reversible: assigning `undefined` through the accessor would leave
 * the key in the Y.Map holding an undefined value — invisible through the
 * getter, but synced to every peer and shipped in every snapshot. A pool whose
 * last lane is removed goes back to its pre-lane bytes.
 */
function writeLanes(
  std: BlockStdScope,
  model: BpmnPoolElementModel,
  lanes: readonly BpmnLane[]
): void {
  if (lanes.length === 0) {
    model.clearField('lanes');
    return;
  }
  std.get(EdgelessCRUDIdentifier).updateElement(model.id, {
    lanes: [...lanes],
  });
}

/**
 * Append a lane to every selected pool.
 *
 * ## One lane, not two
 *
 * Adding the FIRST lane creates ONE lane, covering the whole pool. Seeding two
 * would invent a subdivision the user did not ask for and then make them delete
 * half of it. One lane is the honest reading of "add a lane": the pool now has
 * a lane, it happens to be all of it, and the second click gives them the
 * second one.
 *
 * Since the lane title band (PO recette, 2026-08-26) that first click is also
 * VISIBLE: a named strip appears down the leading edge of a pool that had none.
 * Before it, a single lane was indistinguishable from no lane at all, and the
 * gesture looked broken until the second click.
 *
 * ## `Lane N` is a SEED, resolved once at placement
 *
 * The default name is a plain persisted string, exactly like the pool's own
 * `'Pool'` default: it is written into the document by this action and is the
 * user's to rewrite from that moment on. Since the i18n pass (#278) it goes
 * through the translation seam exactly as `nodeLabelKey` does for a node's
 * caption — resolved HERE, once, so a lane added in a translated host starts
 * in that language, and never re-resolved afterwards: a lane the author has
 * since renamed is document content, and nothing here revisits it. `{{n}}` is
 * the count AFTER this lane, so the first is `Lane 1`.
 *
 * ## The pool grows by one lane
 *
 * From the second lane on, the pool grows by the newcomer's band, so every lane
 * already there keeps its height and what is drawn in it stays in it. Sharing
 * the old height out instead shrank every lane (recette 2026-12-04: three lanes
 * of 66 units in the toolbar's 200, a 108-unit task taller than its lane). The
 * newcomer's weight is the average, so its band is the pool's height over the
 * lane count, and the frame grows downwards by exactly that. The first lane is
 * the whole pool and changes nothing of its size. Lanes and frame are written in
 * one transaction, so a peer never sees one without the other.
 */
export function addBpmnLane(std: BlockStdScope): void {
  const pools = bpmnPoolsForLaneEdit(std);
  if (pools.length === 0) return;

  // Before the writes: `Store.transact` is not an undo boundary, and one
  // capture for the whole gesture is what makes several pools take their lane
  // in a single undo step.
  std.store.captureSync();

  for (const model of pools) {
    const lanes = bpmnLanesOf(model);
    // The new lane takes an equal share: the average of what is already there
    // is the weight that leaves every existing lane the same size relative to
    // its neighbours, and gives the newcomer the room a typical one has. `1`
    // for the first, where there is no average and the unit is arbitrary.
    const size = lanes.length
      ? lanes.reduce((sum, lane) => sum + lane.size, 0) / lanes.length
      : 1;
    const n = lanes.length + 1;
    const next = [
      ...lanes,
      {
        id: generateElementId(),
        name: translateKey(std, LANE_NAME_KEY, LANE_NAME_FALLBACK, { n }),
        size,
      },
    ];
    if (lanes.length === 0) {
      writeLanes(std, model, next);
      continue;
    }
    const frame = model.elementBound;
    const plot = backgroundPlot(BPMN_POOL_BACKGROUND, frame.w, frame.h);
    const grown = plot.height / lanes.length;
    std.store.transact(() => {
      writeLanes(std, model, next);
      std.get(EdgelessCRUDIdentifier).updateElement(model.id, {
        xywh: new Bound(frame.x, frame.y, frame.w, frame.h + grown).serialize(),
      });
    });
  }
}

/**
 * Remove the FOCUSED lane of every selected pool, or its LAST lane when none is
 * focused.
 *
 * Focused and not selected, because a lane is not selectable: it is a slice of
 * the pool's plot, painted by the background primitive, with no element of its
 * own. A single click on its title strip, in a selected pool, focuses it
 * ({@link bpmnFocusedLaneIndex}). With nothing focused, removing from the end
 * is the gesture that undoes the one that added it.
 *
 * ## The band goes, and nothing is cut
 *
 * Containment here is geometric — a task is "in" a lane because its centre
 * falls in that rectangle, which is how the audit reports it — so a removal
 * must leave every other boundary where it was, or it crosses what is drawn
 * there. Sharing the removed height out among the lanes left did exactly that
 * (recette 2026-12-04). Two cases, and no boundary moves through an artefact in
 * either:
 *
 * - an EMPTY lane takes its band with it: the pool shrinks by its height, and
 *   what is drawn in the lanes below moves up by as much, so it stays in its
 *   lane (connectors follow their ends, as on any move);
 * - a lane that still HOLDS something is merged into its neighbour — the lane
 *   above, or the one below for the first — which takes its weight, so the
 *   pool keeps its size, nothing moves and nothing it held is deleted or left
 *   outside the pool. The neighbour's name is the one kept: it is the lane the
 *   author did not remove.
 *
 * The pool's only lane goes alone and the pool keeps its size, back to its
 * bytes before the first lane. One capture for the gesture, one transaction per
 * pool. A locked artefact is never moved: one in the removed lane, or in a
 * lane below it, makes the lane held, so the merge applies.
 */
export function removeBpmnLane(std: BlockStdScope): void {
  const pools = bpmnPoolsForLaneEdit(std);
  if (pools.length === 0) return;

  const withLanes = pools.filter(model => bpmnLanesOf(model).length > 0);
  if (withLanes.length === 0) return;

  std.store.captureSync();
  for (const model of withLanes) {
    const lanes = bpmnLanesOf(model);
    // The FOCUSED lane when the user picked one (a click on its title strip),
    // the last one otherwise — which is still the one the previous "Add lane"
    // added.
    const focused = bpmnFocusedLaneIndex(std, model);
    const gone = focused ?? lanes.length - 1;
    const rest = lanes.filter((_, i) => i !== gone);
    if (rest.length === 0) {
      writeLanes(std, model, rest);
      continue;
    }

    const frame = model.elementBound;
    const plot = backgroundPlot(BPMN_POOL_BACKGROUND, frame.w, frame.h);
    const prefix = BPMN_POOL_BACKGROUND.instanceZones?.idPrefix ?? 'lane';
    const band = backgroundInstanceZones(BPMN_POOL_BACKGROUND, {
      lanes,
    }).find(zone => zone.id === `${prefix}:${lanes[gone].id}`);
    // What is drawn in the pool, by the index of the lane its centre is in —
    // read BEFORE the write, like the move. By CENTRE, as `bpmnLaneOf` and the
    // audit read it, so a task overhanging the frame's edge still counts; what
    // encloses the pool (a frame drawn around it) is in no lane and stays.
    const matter = lanePoolMatter(std, model, false)
      .map(element => {
        const bound = Bound.deserialize(element.xywh);
        const lane = bpmnLaneOf(model, bound);
        return {
          element,
          bound,
          index: lane ? lanes.findIndex(entry => entry.id === lane.id) : -1,
        };
      })
      .filter(
        entry =>
          frame.containsPoint(entry.bound.center) &&
          !entry.bound.contains(frame)
      );

    // A lane the paint already drops (a size a peer wrote wrong) has no band
    // to take away: it goes, and nothing else changes.
    if (!band) {
      writeLanes(std, model, rest);
      continue;
    }
    // Held: something in the lane itself, or what the shift would leave
    // behind below the band — a LOCKED artefact in a lane under it, or one in
    // no lane at all (its centre on the participant band).
    const bandTop = frame.y + plot.y0 + band.rect.y * plot.height;
    const held = matter.some(
      entry =>
        entry.index === gone ||
        (entry.index > gone && entry.element.isLocked()) ||
        (entry.index === -1 && entry.bound.center[1] >= bandTop)
    );
    if (held) {
      const into = gone > 0 ? gone - 1 : 1;
      writeLanes(
        std,
        model,
        lanes
          .map((lane, i) =>
            i === into ? { ...lane, size: lane.size + lanes[gone].size } : lane
          )
          .filter((_, i) => i !== gone)
      );
      continue;
    }

    const height = band.rect.h * plot.height;
    std.store.transact(() => {
      writeLanes(std, model, rest);
      const crud = std.get(EdgelessCRUDIdentifier);
      crud.updateElement(model.id, {
        xywh: new Bound(
          frame.x,
          frame.y,
          frame.w,
          frame.h - height
        ).serialize(),
      });
      for (const { element, bound, index } of matter) {
        if (index <= gone) continue;
        crud.updateElement(element.id, {
          xywh: bound.moveDelta(0, -height).serialize(),
        });
      }
    });
  }
}

/**
 * What a lane gesture carries: the artefacts on `pool` (wholly inside it when
 * `strict`, touching it otherwise), without the pool, the connectors (they
 * follow their endpoints) and the groups and mind maps (their bound derives
 * from their children, which are moved on their own).
 */
function lanePoolMatter(
  std: BlockStdScope,
  pool: BpmnPoolElementModel,
  strict: boolean
) {
  return gfxOf(std)
    .grid.search(pool.elementBound, { strict })
    .filter(
      element =>
        element !== pool &&
        !(element instanceof ConnectorElementModel) &&
        !(element instanceof GfxGroupLikeElementModel)
    );
}

/* ── Export (BPMN 2.0 XML) ────────────────────────────────────────────── */

/**
 * The pools of the current selection, WITHOUT the two filters a lane gesture
 * applies.
 *
 * `bpmnPoolsForLaneEdit` refuses a read-only document and a locked pool because
 * it is about to write to them. An export writes nothing: it reads the board
 * and hands the reader a file. A process published read-only, or a pool an
 * author locked precisely because it is finished, is exactly the board somebody
 * wants to take to bpmn.io — refusing it there would be a filter copied for the
 * shape of it rather than for the reason.
 */
export function bpmnPoolsSelected(std: BlockStdScope): BpmnPoolElementModel[] {
  return gfxOf(std).selection.selectedElements.filter(
    (model): model is BpmnPoolElementModel =>
      model instanceof BpmnPoolElementModel
  );
}

/**
 * Everything on the surface the exporter speaks about, in document order.
 *
 * The half that needs an editor, and only that half: reading the surface. The
 * picking is {@link bpmnBoardFrom}, which the interchange capability calls with
 * the same elements and no `std` at all (`docs/adr/0012`, P3).
 */
export function bpmnBoardOf(std: BlockStdScope): BpmnExportBoard {
  return bpmnBoardFrom(gfxOf(std).surface?.elementModels ?? []);
}

/**
 * What the downloaded file is called, minus the extension.
 *
 * The document's own title first — a board is what the file is OF — then the
 * name of the pool whose toolbar launched the export, then a last resort. Which
 * of the three it is, is the only thing this function decides; making the
 * answer safe to write to disk is {@link bpmnSafeFilename}, so the command and
 * the interchange capability cannot name the same board differently.
 */
export function bpmnExportFilename(std: BlockStdScope): string {
  const title = std.store.workspace.meta.getDocMeta(std.store.id)?.title;
  const pool = bpmnPoolsSelected(std)[0]?.name;
  return bpmnSafeFilename(title || pool);
}

/**
 * Serialize the whole board as BPMN 2.0 XML and hand it to the browser.
 *
 * Three steps, and only the first and the last know what an editor is: read the
 * surface, run the DECLARED capability (`docs/adr/0012`), download what it
 * produced. The middle step is not re-implemented here — the document, the
 * filename and the content type all come out of `BPMN_XML_EXPORT.run`, so the
 * command and the registry cannot describe the same board differently. There is
 * one door; the registry is the label on it.
 *
 * A plain import rather than a DI lookup: the capability is a pure function and
 * a value, resolving it through the container would buy nothing here, and P3 is
 * explicit that the registry is the editor's view of these functions, not a
 * gate in front of them.
 */
export function exportBpmnXmlFile(std: BlockStdScope): void {
  const elements = gfxOf(std).surface?.elementModels ?? [];
  const name = bpmnExportFilename(std);
  const { text, filename, mime } = BPMN_XML_EXPORT.run(elements, { name });
  // The charset is the browser's business, not the format's: `mime` is what
  // `.bpmn` IS, and this is how a blob is told to carry it.
  downloadBlob(new Blob([text], { type: `${mime};charset=utf-8` }), filename);

  // The `warnings` channel, spent. The writer has been populating it since
  // #149 and the command dropped it on the floor — a #159 review nit, and the
  // one thing that made "an export loses things too, and the user who clicked
  // Export is the one person entitled to be told" false in the only place a
  // user stands. A warning is never an error: the file downloaded, and it is
  // valid; what it could not say is what this names.
  //
  // Read straight from the PURE exporter rather than through
  // `BPMN_XML_EXPORT.run` above: the interchange capability's `warnings` is
  // `readonly string[]` (a seam shared with every other format, resolved to
  // its English fallback with no `std` to ask), while the STRUCTURED
  // `BpmnExportWarning[]` — key, fallback, params — is what `translateKey`
  // needs. Calling the exporter a second time costs nothing beyond CPU (it is
  // pure and deterministic on the same `elements`/`name`), and keeps the
  // downloaded bytes on the one door `BPMN_XML_EXPORT.run` already is.
  const { warnings } = exportBpmnXmlWithWarnings(bpmnBoardFrom(elements), {
    name,
  });
  if (warnings.length === 0) return;
  notifyBpmn(std, {
    title: translateKey(std, EXPORT_WARNINGS_KEY, EXPORT_WARNINGS_FALLBACK),
    message: warnings
      .map(w => translateKey(std, w.key, w.fallback, w.params))
      .join('\n'),
    accent: 'warning',
  });
}

/**
 * The one wording this file still owns: what a WRITER could not say.
 *
 * The import's wordings moved to the pipeline that writes them
 * (`affine-block-surface`, `extensions/interchange-import.ts`) — one set of
 * keys for every format, with the format's own name composed into them, so a
 * host translates "file imported" once instead of once per format. This one
 * stays because no other format's writer speaks through it.
 */
const EXPORT_WARNINGS_KEY = 'com.labre.commands.bpmn.exportXml.warnings';
const EXPORT_WARNINGS_FALLBACK = 'What this export could not write down';

/**
 * The notification seam, or silence.
 *
 * `getOptional`, like every other call site in the library: the host injects a
 * `NotificationService` (labreapp does, the standalone playground does not), and
 * a framework that assumed one would be a framework the playground cannot run.
 * Nothing here decides that an export said nothing because nobody was
 * listening — the file downloaded either way.
 */
function notifyBpmn(
  std: BlockStdScope,
  options: {
    title: string;
    message: string;
    accent: 'info' | 'warning' | 'error';
  }
): void {
  std.getOptional(NotificationProvider)?.notify({
    title: options.title,
    message: options.message,
    accent: options.accent,
    // Long enough to read a paragraph of remarks, and still self-dismissing:
    // an import report is not a modal, and a toast the user has to close is a
    // toast that interrupts the next thing they were doing.
    duration: 8000,
  });
}

/* ── Import (BPMN 2.0 XML) ────────────────────────────────────────────── */

/**
 * Write an imported board onto the surface, and give back the ids it minted.
 *
 * BPMN's name for {@link materializeInterchangeImport}, which is where the two
 * passes live and are documented (`docs/adr/0012`, D3). Nothing in them was
 * ever about BPMN except the payload key the source ids ride under, so the
 * function moved to the surface package when the second format asked for it and
 * this name stayed: it is what the chromium round trip calls, and a test that
 * proves the shipped command has to keep calling the shipped function.
 */
export function materializeBpmnImport(
  std: BlockStdScope,
  elements: readonly SerializedElementProps[]
): string[] {
  return materializeInterchangeImport(std, BPMN_FORMAT_ID, elements);
}

/**
 * Say what the import did — the summary, and the remarks.
 *
 * BPMN's name for {@link reportInterchangeImport}, which is where the argument
 * for a toast plus a console table lives (ADR 0012's open question 4, v1). The
 * format is a word in the sentence now rather than a wording per format, so
 * what a user reads is unchanged: the counts, and `BPMN` before the version the
 * reader actually read.
 */
export function reportBpmnImport(
  std: BlockStdScope,
  report: InterchangeReport
): void {
  reportInterchangeImport(std, BPMN_XML_FORMAT, report);
}

/**
 * Read a `.bpmn` file the user picks, draw it, and say what it cost.
 *
 * The whole gesture is {@link runInterchangeImportFile}, over the capability
 * BPMN declares: pick the file, run the DECLARED reader, write what it
 * returned, fit the drawing, report. `BPMN_XML_IMPORT.run` is the same function
 * labre-mcp calls, so the command and the registry cannot read the same file
 * differently — one door, and the registry is the label on it. The picker's
 * filter comes off `BPMN_XML_FORMAT` rather than off the shared `FileTypes`
 * table, which is why `.xml` is declared there: half the tools in the wild
 * write a process under the generic extension, and what the file actually IS is
 * decided by the reader, which throws on anything that is not a BPMN
 * `<definitions>`.
 */
export async function importBpmnXmlFile(std: BlockStdScope): Promise<void> {
  await runInterchangeImportFile(std, BPMN_XML_IMPORT);
}

/**
 * Read an SVG the user picks as a BPMN sketch, and say what it cost.
 *
 * The same four steps as the `.bpmn` import, over a different declared
 * capability — which is the whole point of the seam: a second format costs a
 * declaration and a command, not a pipeline. What differs is the PROMISE, and
 * the promise is made by the command's own label and description before the
 * picker ever opens (`docs/adr/0012`, P2): recognition, best effort, no
 * round-trip, the shapes of the BPMN convention as artefacts (`svg-import.ts`),
 * and a level-1 sketch, which the author then promotes, for everything else.
 */
export async function importBpmnSvgFile(std: BlockStdScope): Promise<void> {
  await runInterchangeImportFile(std, BPMN_SVG_IMPORT);
}

/**
 * Rename one lane of one pool. Called by the in-place editor
 * (`element-view.ts`); exported so a unit test can assert the write without an
 * editor around it.
 *
 * An empty name REMOVES the key rather than storing `''`: the renderer already
 * treats both as "no name", and one of the two would be a second way to say the
 * same thing that only the bytes can tell apart.
 */
export function renameBpmnLane(
  std: BlockStdScope,
  model: BpmnPoolElementModel,
  index: number,
  name: string
): void {
  const lanes = bpmnLanesOf(model);
  const lane = lanes[index];
  if (!lane) return;

  const trimmed = name.trim();
  if ((lane.name ?? '') === trimmed) return;

  const next = lanes.map((entry, i) =>
    i === index
      ? {
          id: entry.id,
          ...(trimmed ? { name: trimmed } : {}),
          size: entry.size,
        }
      : entry
  );
  std.store.captureSync();
  writeLanes(std, model, next);
}

/**
 * Move the lane at `from` to `to` inside `pool`, carrying what is drawn in it.
 *
 * A lane is a slice of the pool's plot, and what is "in" it is decided by
 * geometry: the centre of an artefact, read by {@link bpmnLaneOf}. Reordering
 * the `lanes` array alone would leave every task where it was on the canvas and
 * silently hand it to whichever lane now covers that spot — the user moves the
 * Sales lane up and finds their sales tasks filed under Ops. So the gesture
 * moves both: the array is reordered, and every unlocked artefact wholly inside
 * the pool is translated by the vertical shift of the lane its centre was in.
 * Connectors attached to them follow through the connector watcher, as on any
 * other move.
 *
 * A GESTURE-time write, not a cascade: it runs once, on the author's client,
 * from a command, and a peer receives the reorder and the moves as ordinary
 * updates. No stored-format change either: the same `lanes` array, the same
 * `xywh` props.
 *
 * One `captureSync`, then one `transact`, so the reorder and every move are ONE
 * undo step. Refused — and nothing written, so no empty undo entry — on a
 * read-only document, a locked pool, an index that names no lane, or a move to
 * where the lane already is. Returns whether it wrote.
 *
 * ponytail: a connector attached to nothing, drawn inside a lane, stays where
 * it is, and a locked artefact is left behind; the upgrade is to translate the
 * free endpoints too, here and nowhere else.
 */
export function moveBpmnLane(
  std: BlockStdScope,
  pool: BpmnPoolElementModel,
  from: number,
  to: number
): boolean {
  if (std.store.readonly || pool.isLocked()) return false;
  if (from === to) return false;
  const lanes = bpmnLanesOf(pool);
  if (!lanes[from] || !lanes[to]) return false;

  const next = [...lanes];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);

  // Each band's top, before and after, read off the painted partition: the
  // normalisation the renderer and the audit use, so an artefact moves by
  // exactly the distance its lane moves on the canvas.
  const frame = pool.elementBound;
  const plot = backgroundPlot(BPMN_POOL_BACKGROUND, frame.w, frame.h);
  const topsOf = (rows: readonly BpmnLane[]) =>
    new Map(
      backgroundInstanceZones(BPMN_POOL_BACKGROUND, { lanes: rows }).map(
        zone => [zone.id, zone.rect.y * plot.height] as const
      )
    );
  const before = topsOf(lanes);
  const after = topsOf(next);
  const prefix = BPMN_POOL_BACKGROUND.instanceZones?.idPrefix ?? 'lane';

  // Membership BEFORE the write: once the array is reordered the bands are
  // where the lanes are going, and a centre would read the wrong lane.
  const moves: { id: string; xywh: string }[] = [];
  for (const element of lanePoolMatter(std, pool, true)) {
    if (element.isLocked()) continue;
    const bound = Bound.deserialize(element.xywh);
    const lane = bpmnLaneOf(pool, bound);
    if (!lane) continue;
    const key = `${prefix}:${lane.id}`;
    const dy = (after.get(key) ?? 0) - (before.get(key) ?? 0);
    if (dy === 0) continue;
    moves.push({ id: element.id, xywh: bound.moveDelta(0, dy).serialize() });
  }

  std.store.captureSync();
  std.store.transact(() => {
    writeLanes(std, pool, next);
    const crud = std.get(EdgelessCRUDIdentifier);
    for (const { id, xywh } of moves) crud.updateElement(id, { xywh });
  });
  return true;
}

/**
 * Something that knows which lane of a pool is FOCUSED — the pool's view
 * (`BpmnPoolView`) in an editor, a plain object in a test.
 *
 * A lane is not an element, so it cannot be selected; the lane commands need
 * another way to know which lane the user means. The focus is set by a single
 * click on a lane's title strip in a selected pool, and it is on-screen state
 * and nothing more: held by the view, never stored, never synced, dropped when
 * the pool is deselected. Another viewer of the same document has their own or
 * none. An id rather than an index, so the focus follows the lane it names
 * through a move.
 */
export interface BpmnLaneFocusHolder {
  readonly focusedLaneId: string | null;
}

/**
 * The index of `pool`'s focused lane in this editor, or `null` when none is
 * focused or the focused one is gone (removed by a peer, undone away).
 *
 * Read through {@link BpmnLaneFocusHolder} rather than the view class, so the
 * commands do not import the view.
 */
export function bpmnFocusedLaneIndex(
  std: BlockStdScope,
  pool: BpmnPoolElementModel
): number | null {
  const holder = gfxOf(std).view?.get(pool.id) as
    | Partial<BpmnLaneFocusHolder>
    | null
    | undefined;
  const id = holder?.focusedLaneId;
  if (!id) return null;
  const index = bpmnLanesOf(pool).findIndex(lane => lane.id === id);
  return index < 0 ? null : index;
}

/**
 * The selected pool whose focused lane can move one step `by` (`-1` up, `1`
 * down), and the lane's index — `null` when no such pool is selected.
 *
 * The first one that qualifies: a lane is focused by clicking it, on one pool
 * at a time, so a selection holding two pools still names at most one lane.
 */
export function bpmnLaneToMove(
  std: BlockStdScope,
  by: -1 | 1
): { pool: BpmnPoolElementModel; index: number } | null {
  for (const pool of bpmnPoolsForLaneEdit(std)) {
    const index = bpmnFocusedLaneIndex(std, pool);
    if (index === null) continue;
    if (!bpmnLanesOf(pool)[index + by]) continue;
    return { pool, index };
  }
  return null;
}

/** Move the focused lane of the selected pool one step up. */
export function moveBpmnLaneUp(std: BlockStdScope): void {
  const target = bpmnLaneToMove(std, -1);
  if (target) moveBpmnLane(std, target.pool, target.index, target.index - 1);
}

/** Move the focused lane of the selected pool one step down. */
export function moveBpmnLaneDown(std: BlockStdScope): void {
  const target = bpmnLaneToMove(std, 1);
  if (target) moveBpmnLane(std, target.pool, target.index, target.index + 1);
}
