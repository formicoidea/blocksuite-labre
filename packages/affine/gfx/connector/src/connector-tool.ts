import {
  CanvasElementType,
  DefaultTool,
  OverlayIdentifier,
} from '@labre/affine-block-surface';
import {
  type Connection,
  type ConnectorElementModel,
  type ConnectorElementProps,
  ConnectorMode,
  DEFAULT_POLYGON_VERTICES,
  GroupElementModel,
  ShapeElementModel,
  ShapeType,
} from '@labre/affine-model';
import {
  EditPropsStore,
  TelemetryProvider,
} from '@labre/affine-shared/services';
import type { IBound, IVec } from '@labre/global/gfx';
import { Bound, polygonCentroid } from '@labre/global/gfx';
import type { PointerEventState } from '@labre/std';
import { BaseTool, type GfxModel } from '@labre/std/gfx';

import {
  calculateNearestLocation,
  type ConnectionOverlay,
  ConnectorEndpointLocations,
  ConnectorEndpointLocationsOnTriangle,
  ConnectorEndpointLocationsWithCenter,
  getConnectorSnapOrigin,
  isCenterAnchorEligible,
} from './connector-manager';
import { resolveConnectorDragPoint } from './connector-snap.js';

enum ConnectorToolMode {
  // Dragging connect
  Dragging,
  // Quick connect
  Quick,
}

export type ConnectorToolOptions = {
  mode: ConnectorMode;
  /**
   * Semantic role (`<framework>:<role>`) stamped on the connectors drawn while
   * this activation lasts — a framework toolbox activates the tool for a typed
   * edge (e.g. `wardley:dependency`). Left out for the plain connector tool:
   * the edge then stays neutral and no `role` key is written.
   */
  role?: string;
  /**
   * The FIVE stroke-and-marker props a framework toolbox arms its flow with
   * (e.g. solid + filled triangle for a BPMN sequence flow) — the ones the
   * stencils actually distinguish each other by. Applied at creation only,
   * where explicit props win over the user's last plain-connector props, and
   * NEVER recorded into `EditPropsStore`: arming a typed flow must not restyle
   * the plain connector tool (BPMN 2.0 p.40 — other connectors must not adopt
   * a flow's line style). Left out for the plain tool, which keeps drawing
   * with the user's own last props.
   *
   * Deliberately NOT the whole look: a connector's other styled props —
   * `rough`, `labelStyle` and the rest — are outside this bag and still come
   * from the user's last plain-connector props, exactly as they did before
   * this option existed. No framework declares them today, so nothing is lost;
   * a framework that needs one must widen this `Pick` rather than reach for
   * the store.
   */
  style?: Partial<
    Pick<
      ConnectorElementProps,
      | 'stroke'
      | 'strokeStyle'
      | 'strokeWidth'
      | 'frontEndpointStyle'
      | 'rearEndpointStyle'
    >
  >;
};

export class ConnectorTool extends BaseTool<ConnectorToolOptions> {
  static override toolName: string = 'connector';

  // Likes pressing `ESC`
  private _allowCancel = false;

  private _connector: ConnectorElementModel | null = null;

  private _mode: ConnectorToolMode = ConnectorToolMode.Dragging;

  private _source: Connection | null = null;

  private _sourceBounds: IBound | null = null;

  private _sourceLocations: IVec[] = ConnectorEndpointLocations;

  private _startPoint: IVec | null = null;

  private get _overlay() {
    return this.std.get(OverlayIdentifier('connection')) as ConnectionOverlay;
  }

  private _createConnector() {
    if (!(this._source && this._startPoint) || !this.gfx.surface) {
      this._source = null;
      this._startPoint = null;
      return;
    }

    this.doc.captureSync();
    const id = this.gfx.surface.addElement({
      type: CanvasElementType.CONNECTOR,
      // The activation's own style, if any: explicit props win over the
      // user's last plain-connector props in the edit-props middleware, so a
      // framework look never passes through the shared store.
      ...this.activatedOption.style,
      mode: this.activatedOption.mode,
      // `undefined` writes nothing: a neutral edge keeps no `role` key.
      role: this.activatedOption.role,
      source: this._source,
      target: { position: this._startPoint },
    });

    this.gfx.std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
      control: 'canvas:draw',
      page: 'whiteboard editor',
      module: 'toolbar',
      segment: 'toolbar',
      type: CanvasElementType.CONNECTOR,
    });

    const connector = this.gfx.getElementById(id);
    if (!connector) {
      this._source = null;
      this._startPoint = null;
      return;
    }

    this._connector = connector as ConnectorElementModel;
  }

  /** A move of the gesture that created `connector`, however slow it is. */
  private _draw(
    connector: ConnectorElementModel,
    props: Partial<Pick<ConnectorElementModel, 'source' | 'target'>>
  ) {
    // Its step stays open while the button is held.
    const { undoManager } = this.doc.history;
    if (undoManager.lastChange > 0) undoManager.lastChange = Date.now();
    this.gfx.updateElement(connector, props);
  }

  override click() {
    if (this._mode === ConnectorToolMode.Dragging) return;
    if (!this._connector) return;

    const { id, source, target } = this._connector;
    let focusedId = id;

    if (source?.id && !target?.id) {
      focusedId = source.id;
      this._allowCancel = true;
    }

    this.gfx.tool.setTool(DefaultTool);
    this.gfx.selection.set({ elements: [focusedId] });
  }

  override deactivate() {
    const id = this._connector?.id;

    if (this._allowCancel && id && !this.doc.readonly) {
      this.gfx.surface?.deleteElement(id);
    }

    this._overlay?.clear();
    this._mode = ConnectorToolMode.Dragging;
    this._connector = null;
    this._source = null;
    this._sourceBounds = null;
    this._startPoint = null;
    this._allowCancel = false;
  }

  override dragEnd() {
    if (this._mode === ConnectorToolMode.Quick) return;
    if (!this._connector) return;

    const connector = this._connector;

    this.doc.captureSync();

    this.gfx.tool.setTool(DefaultTool);
    this.gfx.selection.set({ elements: [connector.id] });
  }

  override dragMove(e: PointerEventState) {
    // Quick connect follows the pointer without a drag of its own and keeps
    // binding to the shape under it, so Shift only snaps when dragging (#843).
    this.findTargetByPoint(
      [e.x, e.y],
      e.keys.shift && this._mode === ConnectorToolMode.Dragging
    );
  }

  override dragStart() {
    if (this._mode === ConnectorToolMode.Quick) return;

    this._createConnector();
  }

  findTargetByPoint(point: IVec, shift = false) {
    if (!this._connector || !this.gfx.surface) return;

    const { _connector } = this;

    point = this.gfx.viewport.toModelCoord(point[0], point[1]);

    // Holding Shift snaps the angle to 15 degree steps and keeps the target
    // free, so no element is highlighted or bound (#843). The angle is
    // measured from where the source will be once the target is free, which
    // for a source bound to an element without a fixed anchor depends on the
    // snapped point itself. Only the target moves: the source stays the
    // source (ADR 0010).
    const snap = resolveConnectorDragPoint({
      origin: shift
        ? (getConnectorSnapOrigin(_connector, 'source', id =>
            this.gfx.getElementById(id)
          ) ??
          this._startPoint ??
          point)
        : undefined,
      point,
      shift,
    });
    if (snap.snapped) {
      this._overlay?.clear();
      this._draw(_connector, { target: { position: snap.point } });
      return;
    }

    const excludedIds = [];
    if (_connector.source?.id) {
      excludedIds.push(_connector.source.id);
    }

    const target = this._overlay?.renderConnector(point, excludedIds);
    this._draw(_connector, { target });
  }

  override pointerDown(e: PointerEventState) {
    this._startPoint = this.gfx.viewport.toModelCoord(e.x, e.y);
    this._source = this._overlay?.renderConnector(this._startPoint) ?? null;
  }

  override pointerMove(e: PointerEventState) {
    if (this._mode === ConnectorToolMode.Dragging) return;
    if (!this._sourceBounds) return;
    if (!this._connector) return;
    const sourceId = this._connector.source?.id;
    if (!sourceId) return;

    const point = this.gfx.viewport.toModelCoord(e.x, e.y);
    const target = this._overlay!.renderConnector(point, [sourceId]);

    this._allowCancel = !target.id;
    this._connector.source.position = calculateNearestLocation(
      point,
      this._sourceBounds,
      this._sourceLocations
    );
    this._draw(this._connector, {
      target,
      source: this._connector.source,
    });
  }

  override pointerUp(_: PointerEventState): void {
    this._overlay?.clear();
  }

  quickConnect(point: IVec, element: GfxModel) {
    this._startPoint = this.gfx.viewport.toModelCoord(point[0], point[1]);
    this._mode = ConnectorToolMode.Quick;
    this._sourceBounds = Bound.deserialize(element.xywh);
    this._sourceBounds.rotate = element.rotate;
    if ((element as { centerAnchorOnly?: boolean }).centerAnchorOnly) {
      // Framework nodes (EDGY, Wardley, BPMN, C4, UML) connect from their
      // center only — tested BEFORE the polygon case, or an EDGY Activity
      // chevron or a Wardley accelerator offered its vertices (#828), unlike
      // `getAnchors`, which gives them the center alone.
      this._sourceLocations = [[0.5, 0.5]];
    } else if (
      element instanceof ShapeElementModel &&
      element.shapeType === ShapeType.Polygon
    ) {
      // Use polygon vertices and edge midpoints as endpoint locations
      const verts: number[][] = element.vertices ?? DEFAULT_POLYGON_VERTICES;
      const locations: IVec[] = [];
      for (let i = 0; i < verts.length; i++) {
        locations.push([verts[i][0], verts[i][1]]);
        const next = verts[(i + 1) % verts.length];
        locations.push([
          (verts[i][0] + next[0]) / 2,
          (verts[i][1] + next[1]) / 2,
        ]);
      }
      // Geometric centroid as a center anchor (gated on the global toggle),
      // mirroring the center anchor offered for other shape types.
      const centerAnchorEnabled =
        this.std
          .getOptional(EditPropsStore)
          ?.getStorage('connectorCenterAnchor') ?? true;
      if (centerAnchorEnabled) {
        locations.push(polygonCentroid(verts));
      }
      this._sourceLocations = locations;
    } else {
      const centerAnchorEnabled =
        this.std
          .getOptional(EditPropsStore)
          ?.getStorage('connectorCenterAnchor') ?? true;
      this._sourceLocations =
        element instanceof ShapeElementModel &&
        element.shapeType === ShapeType.Triangle
          ? ConnectorEndpointLocationsOnTriangle
          : centerAnchorEnabled && isCenterAnchorEligible(element)
            ? ConnectorEndpointLocationsWithCenter
            : ConnectorEndpointLocations;
    }

    this._source = {
      id: element.id,
      position: calculateNearestLocation(
        this._startPoint,
        this._sourceBounds,
        this._sourceLocations
      ),
    };
    this._allowCancel = true;

    this._createConnector();

    if (element instanceof GroupElementModel && this._overlay) {
      this._overlay.sourceBounds = this._sourceBounds;
    }

    this.findTargetByPoint(point);
  }

  getNextMode() {
    // reorder the enum values
    const modes = [
      ConnectorMode.Curve,
      ConnectorMode.Orthogonal,
      ConnectorMode.Straight,
    ];

    const currentIndex = modes.indexOf(this.activatedOption.mode);
    const nextIndex = (currentIndex + 1) % modes.length;
    return modes[nextIndex];
  }
}
