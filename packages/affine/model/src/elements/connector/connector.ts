import type { IVec, SerializedXYWH, XYWH } from '@labre/global/gfx';
import {
  Bound,
  curveIntersects,
  getBezierNearestPoint,
  getBezierNearestTime,
  getBezierParameters,
  getBezierPoint,
  linePolylineIntersects,
  PointLocation,
  Polyline,
  polyLineNearestPoint,
  Vec,
} from '@labre/global/gfx';
import type {
  BaseElementProps,
  PointTestOptions,
  SerializedElement,
} from '@labre/std/gfx';
import { derive, field, GfxPrimitiveElementModel, local } from '@labre/std/gfx';
import * as Y from 'yjs';

import {
  CONNECTOR_LABEL_MAX_WIDTH,
  type ConnectorCrossing,
  ConnectorLabelOffsetAnchor,
  ConnectorMode,
  DEFAULT_CONNECTOR_MODE,
  DEFAULT_ROUGHNESS,
  FontFamily,
  FontStyle,
  FontWeight,
  type PointStyle,
  StrokeStyle,
  TextAlign,
  type TextStyleProps,
} from '../../consts/index';
import { type Color, DefaultTheme } from '../../themes/index';
import { type ConnectorLabelEnd, connectorEndNear } from './end-label.js';
import { isOrthogonalRoute } from './orthogonal-route.js';

export type SerializedConnection = {
  id?: string;
  position?: `[${number},${number}]` | PointLocation;
};

// at least one of id and position is not null
// both exists means the position is relative to the element
export type Connection = {
  id?: string;
  position?: [number, number];
};

export const getConnectorModeName = (mode: ConnectorMode) => {
  return {
    [ConnectorMode.Straight]: 'Straight',
    [ConnectorMode.Orthogonal]: 'Elbowed',
    [ConnectorMode.Curve]: 'Curve',
  }[mode];
};

export type ConnectorLabelOffsetProps = {
  // [0, 1], `0.5` by default
  distance: number;
  // `center` by default
  anchor?: ConnectorLabelOffsetAnchor;
};

export type ConnectorLabelConstraintsProps = {
  hasMaxWidth: boolean;
  maxWidth: number;
};

export type ConnectorLabelProps = {
  // Label's content
  text?: Y.Text;
  labelEditing?: boolean;
  labelDisplay?: boolean;
  labelXYWH?: XYWH;
  labelOffset?: ConnectorLabelOffsetProps;
  labelStyle?: TextStyleProps;
  labelConstraints?: ConnectorLabelConstraintsProps;

  /**
   * The two END labels — a multiplicity, a role name, a qualifier — each
   * anchored beside the endpoint it belongs to. See ADR 0020; they are FLAT
   * rather than two nested records for the reason spelled out on the
   * accessors.
   */
  sourceLabel?: Y.Text;
  sourceLabelXYWH?: XYWH;
  targetLabel?: Y.Text;
  targetLabelXYWH?: XYWH;
};

export type SerializedConnectorElement = SerializedElement & {
  source: SerializedConnection;
  target: SerializedConnection;
};

export type ConnectorElementProps = BaseElementProps & {
  mode: ConnectorMode;
  stroke: Color;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness?: number;
  rough?: boolean;
  /** See {@link ConnectorElementModel.crossing}. */
  crossing?: ConnectorCrossing;
  source: Connection;
  target: Connection;

  frontEndpointStyle?: PointStyle;
  rearEndpointStyle?: PointStyle;

  /** See {@link ConnectorElementModel.orthogonalRoute} (ADR 0059). */
  orthogonalRoute?: IVec[];
} & ConnectorLabelProps;

export class ConnectorElementModel extends GfxPrimitiveElementModel<ConnectorElementProps> {
  updatingPath = false;

  /**
   * Connectors should always render, even during zoom.
   */
  forceFullRender = true;

  override get connectable() {
    return false as const;
  }

  get connected() {
    return !!(this.source.id || this.target.id);
  }

  override get elementBound() {
    let bounds = super.elementBound;
    if (this.hasLabel()) {
      bounds = bounds.unite(Bound.fromXYWH(this.labelXYWH!));
    }
    for (const box of this.endLabelBoxes()) {
      bounds = bounds.unite(Bound.fromXYWH(box));
    }
    return bounds;
  }

  get type() {
    return 'connector';
  }

  static propsToY(props: ConnectorElementProps) {
    if (typeof props.text === 'string') {
      props.text = new Y.Text(props.text);
    }

    // The two end labels take the same courtesy the centre one does: a caller
    // may hand a plain string and get a `Y.Text` on the element.
    if (typeof props.sourceLabel === 'string') {
      props.sourceLabel = new Y.Text(props.sourceLabel);
    }

    if (typeof props.targetLabel === 'string') {
      props.targetLabel = new Y.Text(props.targetLabel);
    }

    return props;
  }

  override containsBound(bounds: Bound) {
    return (
      this.absolutePath.some(point => bounds.containsPoint(point)) ||
      (this.hasLabel() &&
        Bound.fromXYWH(this.labelXYWH!).points.some(p =>
          bounds.containsPoint(p)
        )) ||
      this.endLabelBoxes().some(box =>
        Bound.fromXYWH(box).points.some(p => bounds.containsPoint(p))
      )
    );
  }

  override getLineIntersections(start: IVec, end: IVec) {
    const { mode, absolutePath: path } = this;

    let intersected = null;

    if (mode === ConnectorMode.Curve && path.length > 1) {
      intersected = curveIntersects(path, [start, end]);
    } else {
      intersected = linePolylineIntersects(start, end, path);
    }

    if (!intersected && this.hasLabel()) {
      intersected = linePolylineIntersects(
        start,
        end,
        Bound.fromXYWH(this.labelXYWH!).points
      );
    }

    if (!intersected) {
      for (const box of this.endLabelBoxes()) {
        intersected = linePolylineIntersects(
          start,
          end,
          Bound.fromXYWH(box).points
        );
        if (intersected) break;
      }
    }

    return intersected;
  }

  /**
   * Calculate the closest point on the curve via a point.
   */
  override getNearestPoint(point: IVec): IVec {
    const { mode, absolutePath: path } = this;

    // Degraded connector (vanished endpoint): no path to project onto.
    if (path.length === 0) {
      return [this.x, this.y];
    }

    if (mode === ConnectorMode.Straight) {
      const first = path[0];
      const last = path[path.length - 1];
      return Vec.nearestPointOnLineSegment(first, last, point, true);
    }

    if (mode === ConnectorMode.Orthogonal) {
      const points = path.map<IVec>(p => [p[0], p[1]]);
      return Polyline.nearestPoint(points, point);
    }

    const b = getBezierParameters(path);
    const t = getBezierNearestTime(b, point);
    const p = getBezierPoint(b, t);
    if (p) return p;

    const { x, y } = this;
    return [x, y];
  }

  /**
   * Calculating the computed distance along a path via a point.
   *
   * The point is relative to the viewport.
   */
  getOffsetDistanceByPoint(point: IVec, bounds?: Bound) {
    const { mode, absolutePath: path } = this;

    // Degraded connector (vanished endpoint): no path to measure along.
    if (path.length === 0) {
      return 0.5;
    }

    let { x, y, w, h } = this;
    if (bounds) {
      x = bounds.x;
      y = bounds.y;
      w = bounds.w;
      h = bounds.h;
    }

    if (path.length === 0) {
      return 0.5;
    }

    point[0] = Vec.clamp(point[0], x, x + w);
    point[1] = Vec.clamp(point[1], y, y + h);

    if (mode === ConnectorMode.Straight) {
      const s = path[0];
      const e = path[path.length - 1];
      const pl = Vec.dist(s, point);
      const fl = Vec.dist(s, e);
      return pl / fl;
    }

    if (mode === ConnectorMode.Orthogonal) {
      const points = path.map<IVec>(p => [p[0], p[1]]);
      const p = Polyline.nearestPoint(points, point);
      const pl = Polyline.lenAtPoint(points, p);
      const fl = Polyline.len(points);
      return pl / fl;
    }

    const b = getBezierParameters(path);
    return getBezierNearestTime(b, point);
  }

  /**
   * Calculating the computed point along a path via a offset distance.
   *
   * Returns a point relative to the viewport.
   */
  getPointByOffsetDistance(offsetDistance = 0.5, bounds?: Bound): IVec {
    const { mode, absolutePath: path } = this;

    // Degraded connector (vanished endpoint): fall back to the bound center.
    if (path.length === 0) {
      const b = bounds ?? this;
      return [b.x + b.w / 2, b.y + b.h / 2];
    }

    if (mode === ConnectorMode.Straight) {
      const first = path[0];
      const last = path[path.length - 1];
      return Vec.lrp(first, last, offsetDistance);
    }

    let { x, y, w, h } = this;
    if (bounds) {
      x = bounds.x;
      y = bounds.y;
      w = bounds.w;
      h = bounds.h;
    }

    if (path.length === 0) {
      return [x + w / 2, y + h / 2];
    }

    if (mode === ConnectorMode.Orthogonal) {
      const points = path.map<IVec>(p => [p[0], p[1]]);
      const point = Polyline.pointAt(points, offsetDistance);
      if (point) return point;
      return [x + w / 2, y + h / 2];
    }

    const b = getBezierParameters(path);
    const point = getBezierPoint(b, offsetDistance);
    if (point) return point;
    return [x + w / 2, y + h / 2];
  }

  override getRelativePointLocation(point: IVec): PointLocation {
    return new PointLocation(
      Bound.deserialize(this.xywh).getRelativePoint(point)
    );
  }

  hasLabel() {
    return Boolean(
      !this.labelEditing &&
        this.labelDisplay &&
        this.labelXYWH &&
        this.text &&
        this.text.length
    );
  }

  /** The content of one end's label, or `undefined` when it has none. */
  endLabelText(end: ConnectorLabelEnd): Y.Text | undefined {
    return end === 'source' ? this.sourceLabel : this.targetLabel;
  }

  /** The box of one end's label, or `undefined` when nothing placed it yet. */
  endLabelXYWH(end: ConnectorLabelEnd): XYWH | undefined {
    return end === 'source' ? this.sourceLabelXYWH : this.targetLabelXYWH;
  }

  /**
   * Whether one end carries a label that should be PAINTED — the end-label
   * twin of `hasLabel()`, gated on the same `labelDisplay` (one switch hides
   * every caption on a connector, which is what the toolbar's toggle means)
   * and on `endLabelEditing` instead of `labelEditing`, so mounting the editor
   * on one end does not blank the other two labels.
   */
  hasEndLabel(end: ConnectorLabelEnd) {
    const text = this.endLabelText(end);
    return Boolean(
      this.endLabelEditing !== end &&
        this.labelDisplay &&
        this.endLabelXYWH(end) &&
        text &&
        text.length
    );
  }

  hasSourceLabel() {
    return this.hasEndLabel('source');
  }

  hasTargetLabel() {
    return this.hasEndLabel('target');
  }

  /** The boxes of the end labels that are currently painted, in end order. */
  endLabelBoxes(): XYWH[] {
    const boxes: XYWH[] = [];
    if (this.hasSourceLabel()) boxes.push(this.sourceLabelXYWH!);
    if (this.hasTargetLabel()) boxes.push(this.targetLabelXYWH!);
    return boxes;
  }

  endLabelIncludesPoint(end: ConnectorLabelEnd, point: IVec) {
    return (
      this.hasEndLabel(end) &&
      Bound.fromXYWH(this.endLabelXYWH(end)!).isPointInBound(point)
    );
  }

  sourceLabelIncludesPoint(point: IVec) {
    return this.endLabelIncludesPoint('source', point);
  }

  targetLabelIncludesPoint(point: IVec) {
    return this.endLabelIncludesPoint('target', point);
  }

  /**
   * Whether a point is reaching for one of the ENDS — the arrowhead, and the
   * label that belongs beside it whether or not it exists yet.
   *
   * ## Why a hairline has to claim more than itself
   *
   * A connector is a stroke a few units wide, so its hit test is the line and
   * nothing else — and an end label is the one thing on a connector that a user
   * aims at BEFORE it exists (`docs/adr/0018`: they aim at the arrowhead). The
   * picker that turns a double-click into "the source label" was written
   * generously for exactly that, and it never got the chance: past `8` units off
   * the stroke (plus half its width when the caller asks for a threshold —
   * {@link includesPoint}'s own tolerance) nothing answered here, so the event
   * reached no view at all and the editor's double-click-on-empty-canvas handler
   * dropped a text block at the arrowhead instead. A text box appears, it is not
   * the label, and the contextual menu's own entry works — which is precisely
   * what the PO reported on 14/09/2026.
   *
   * ## …and why only a connector a FRAMEWORK typed claims it
   *
   * A `CONNECTOR_END_LABEL_GRAB` disc around each endpoint is a large
   * thing to take out of the canvas, and the only gesture that needs it is the
   * one that opens an END label — which is a notation's caption, never a plain
   * arrow's. A connector carrying a `role` is exactly a connector some framework
   * wrote (`uml:association`, `bpmn:sequenceFlow`); a generalist one keeps the
   * hairline it has always had, so a double-click beside a whiteboard arrow
   * still means "add text here" and a click there still reaches whatever is
   * under it.
   *
   * ## …and why it gives the bound element right of way
   *
   * An endpoint sits ON the border of the node it is attached to, so half of
   * every grab disc is INSIDE that node — and a node's body is the target of its
   * own gestures (a UML classifier opens its name compartment there). Claiming
   * that half would take the gesture away from the artefact and give it to the
   * line touching it. So the disc stops at the bound element's own box, and what
   * is left is the half the notation writes a multiplicity in: outside the box,
   * beside the arrowhead.
   *
   * Resolved through the surface rather than remembered, and BOTH ways: a
   * canvas element by id, and a BLOCK — a note, an image, an embed, a frame —
   * through the store, because those are ends a framework binds too and the
   * element resolver alone answers `undefined` for every one of them. It did,
   * and the whole disc was then claimed inside the note. `null` is for an end
   * bound to NOTHING: an unattached end is a free arrowhead in open canvas, and
   * the whole disc around it is the author's target.
   */
  endGrabIncludesPoint(point: IVec): boolean {
    if (this.role === undefined) return false;

    const end = connectorEndNear(this.absolutePath, point);
    if (!end) return false;

    const id = this[end].id;
    const boundTo = id
      ? (this.surface?.getElementById(id) ??
        (this.surface?.store.getBlock(id)?.model as
          | { elementBound?: Bound }
          | undefined))
      : null;
    return !boundTo?.elementBound?.isPointInBound(point);
  }

  override includesPoint(
    x: number,
    y: number,
    options?: PointTestOptions | undefined
  ): boolean {
    const currentPoint: IVec = [x, y];

    if (
      this.labelIncludesPoint(currentPoint as IVec) ||
      this.sourceLabelIncludesPoint(currentPoint) ||
      this.targetLabelIncludesPoint(currentPoint) ||
      this.endGrabIncludesPoint(currentPoint)
    ) {
      return true;
    }

    const { mode, strokeWidth, absolutePath: path } = this;

    // Degraded connector (vanished endpoint): nothing painted, nothing hit.
    // The label check above still applies if a label is displayed.
    if (path.length === 0) {
      return false;
    }

    const point =
      mode === ConnectorMode.Curve
        ? getBezierNearestPoint(getBezierParameters(path), currentPoint)
        : polyLineNearestPoint(path, currentPoint);

    if (!point) {
      return false;
    }

    return (
      Vec.dist(point, currentPoint) <
      (options?.hitThreshold ? strokeWidth / 2 : 0) + 8
    );
  }

  labelIncludesPoint(point: IVec) {
    return (
      this.hasLabel() && Bound.fromXYWH(this.labelXYWH!).isPointInBound(point)
    );
  }

  moveTo(bound: Bound) {
    const oldBound = Bound.deserialize(this.xywh);
    const offset = Vec.sub([bound.x, bound.y], [oldBound.x, oldBound.y]);
    const { source, target } = this;

    if (!source.id && source.position) {
      this.source = {
        position: Vec.add(source.position, offset) as [number, number],
      };
    }

    if (!target.id && target.position) {
      this.target = {
        position: Vec.add(target.position, offset) as [number, number],
      };
    }

    // Translate curveControlPoint by the same offset
    if (this.curveControlPoint) {
      this.curveControlPoint = Vec.add(this.curveControlPoint, offset) as IVec;
    }

    // The custom route is absolute too: the whole connector carries it along.
    // A single endpoint moving never comes through here, which is what keeps
    // the route locked when only a bound shape moves (ADR 0059).
    // A malformed stored value is left exactly as it is (ADR 0059).
    const route = this.orthogonalRoute;
    if (isOrthogonalRoute(route)) {
      this.orthogonalRoute = route.map(point => Vec.add(point, offset) as IVec);
    }

    // Updates Connector's Label position.
    if (this.hasLabel()) {
      const [x, y, w, h] = this.labelXYWH!;
      this.labelXYWH = [x + offset[0], y + offset[1], w, h];
    }

    // The end labels ride along. Dragging the whole connector moves BOTH of
    // its endpoints by the same offset, so "an end label follows its endpoint"
    // and "translate by the connector's offset" are the same movement here;
    // they part company only when a single endpoint moves, which is the path
    // generator's business, not this one's.
    if (this.hasSourceLabel()) {
      const [x, y, w, h] = this.sourceLabelXYWH!;
      this.sourceLabelXYWH = [x + offset[0], y + offset[1], w, h];
    }

    if (this.hasTargetLabel()) {
      const [x, y, w, h] = this.targetLabelXYWH!;
      this.targetLabelXYWH = [x + offset[0], y + offset[1], w, h];
    }
  }

  /**
   * The props a resize or rotation by `matrix` gives this connector.
   *
   * `matrix` is the gesture's TOTAL transform since it started, so it must be
   * applied to the values the connector had when it started — `originalPath`,
   * and `initial` for the two absolute points the connector stores. During
   * the gesture those two are stashed and rewritten on every move: applying
   * the total matrix to the CURRENT value compounded it move after move (a
   * route scaled ×1.25, ×1.5, ×1.75, ×2 was stored ×5.1). Omitted, `initial`
   * is the current value, which is right for a one-shot call.
   */
  resize(
    originalPath: PointLocation[],
    matrix: DOMMatrix,
    initial: {
      curveControlPoint: IVec | null;
      orthogonalRoute: unknown;
    } = this
  ) {
    this.updatingPath = false;

    const path = this.resizePath(originalPath, matrix);
    const props: {
      source?: Connection;
      target?: Connection;
      curveControlPoint?: IVec | null;
      orthogonalRoute?: IVec[];
    } = {};

    if (!this.source.id) {
      props.source = {
        ...this.source,
        position: path[0].toVec() as [number, number],
      };
    }
    if (!this.target.id) {
      props.target = {
        ...this.target,
        position: path[path.length - 1].toVec() as [number, number],
      };
    }

    // Proportionally transform curveControlPoint via the same matrix
    if (initial.curveControlPoint) {
      const { x, y } = new DOMPoint(
        initial.curveControlPoint[0],
        initial.curveControlPoint[1]
      ).matrixTransform(matrix);
      props.curveControlPoint = [x, y];
    }

    // Same matrix for the custom route. A scale keeps its segments
    // axis-aligned; a rotation may not, and the router joins any pair of
    // stored points that are no longer aligned with an elbow (ADR 0059).
    if (isOrthogonalRoute(initial.orthogonalRoute)) {
      props.orthogonalRoute = initial.orthogonalRoute.map(([px, py]) => {
        const { x, y } = new DOMPoint(px, py).matrixTransform(matrix);
        return [x, y] as IVec;
      });
    }

    return props;
  }

  resizePath(originalPath: PointLocation[], matrix: DOMMatrix) {
    if (this.mode === ConnectorMode.Curve) {
      return originalPath.map(point => {
        const [p, t, absIn, absOut] = [
          point,
          point.tangent,
          point.absIn,
          point.absOut,
        ]
          .map(p => new DOMPoint(...p).matrixTransform(matrix))
          .map(p => [p.x, p.y] as IVec);
        const ip = Vec.sub(absIn, p);
        const op = Vec.sub(absOut, p);
        return new PointLocation(p, t, ip, op);
      });
    }

    return originalPath.map(point => {
      const { x, y } = new DOMPoint(...point).matrixTransform(matrix);
      const p: IVec = [x, y];
      return PointLocation.fromVec(p);
    });
  }

  override serialize() {
    const result = super.serialize();
    result.xywh = this.xywh;
    result.source = structuredClone(this.source);
    result.target = structuredClone(this.target);
    return result as SerializedConnectorElement;
  }

  @local()
  accessor absolutePath: PointLocation[] = [];

  /**
   * Absolute control point (in model/world coordinates) for Curve connectors.
   * When set, the cubic Bézier is recalculated so that the curve passes
   * through this point at t = 0.5.  Stored via @field() for Yjs/CRDT
   * persistence.  `null` means "use default automatic tangents".
   *
   * Cleared when connector mode changes.
   */
  @field()
  accessor curveControlPoint: IVec | null = null;

  /**
   * How this connector draws where it crosses a connector painted BELOW it:
   * a `bump` (half-circle hop) or a `gap` (the stroke stops across it). ADR
   * 0060.
   *
   * `undefined` is "flat", the behaviour of every connector before the field
   * existed: the key is never written (`@field()` `init`), and choosing Flat
   * again CLEARS it (`clearField`) rather than storing a third value, so a
   * connector that never hops is byte-identical to one created before ADR
   * 0060 and an older client simply paints it flat.
   *
   * Pure paint: nothing is derived from it and nothing is written when a
   * crossing appears or disappears.
   */
  @field()
  accessor crossing: ConnectorCrossing | undefined = undefined;

  @field('None' as PointStyle)
  accessor frontEndpointStyle!: PointStyle;

  /**
   * Defines the size constraints of the label.
   */
  @field({
    hasMaxWidth: true,
    maxWidth: CONNECTOR_LABEL_MAX_WIDTH,
  } as ConnectorLabelConstraintsProps)
  accessor labelConstraints!: ConnectorLabelConstraintsProps;

  /**
   * Control display and hide.
   */
  @field(true)
  accessor labelDisplay!: boolean;

  /**
   * The offset property specifies the label along the connector path.
   */
  @field({
    distance: 0.5,
    anchor: ConnectorLabelOffsetAnchor.Center,
  } as ConnectorLabelOffsetProps)
  accessor labelOffset!: ConnectorLabelOffsetProps;

  /**
   * Defines the style of the label.
   */
  @field({
    color: DefaultTheme.black,
    fontFamily: FontFamily.Inter,
    fontSize: 16,
    fontStyle: FontStyle.Normal,
    fontWeight: FontWeight.Regular,
    textAlign: TextAlign.Center,
  } as TextStyleProps)
  accessor labelStyle!: TextStyleProps;

  /**
   * Returns a `XYWH` array providing information about the size of a label
   * and its position relative to the viewport.
   */
  @field()
  accessor labelXYWH: XYWH | undefined = undefined;

  /**
   * Local control display and hide, mainly used in editing scenarios.
   */
  @local()
  accessor labelEditing: boolean = false;

  /**
   * The end whose label is currently open in the DOM editor, if any — the
   * end-label twin of `labelEditing`, and `@local()` for the same reason: it
   * is a property of this client's editing session, not of the document.
   *
   * One selector rather than two booleans because only one label can be edited
   * at a time, and because it is the same `'source' | 'target'` the editor's
   * `which` argument carries.
   */
  @local()
  accessor endLabelEditing: ConnectorLabelEnd | null = null;

  @field()
  accessor mode: ConnectorMode = DEFAULT_CONNECTOR_MODE;

  /**
   * The bend points of an ORTHOGONAL connector whose route the user moved by
   * hand, in absolute model coordinates, from the source side to the target
   * side. ADR 0059 — a red-zone addition.
   *
   * ### What it means
   *
   * The interior points of the drawn polyline, ends excluded. The router draws
   * `source end → stub and elbows → these points → elbows and stub → target
   * end`, so a bound shape that moves recomputes only the short joins next to
   * its end: the segments the user placed stay where they were until the next
   * manual move. Read by the orthogonal mode only; any other mode ignores it,
   * and LEAVING the orthogonal mode by a local gesture removes it
   * (`connector-watcher.ts`). Its absence — or anything that is not a list of
   * finite points — is the automatic route.
   *
   * ### Absent by default
   *
   * `undefined`, so the key is never written until a segment handle is
   * dragged, and it is REMOVED (`clearField`), never set to `undefined`, when
   * the route is reset. A connector nobody re-routed stores exactly the keys it
   * stored before this field existed; an older client ignores the key and
   * draws the automatic route. Not `curveControlPoint`'s `null` default, which
   * is written into every connector.
   */
  @field()
  accessor orthogonalRoute: IVec[] | undefined = undefined;

  @derive((path: PointLocation[], instance) => {
    const { x, y } = instance;

    return {
      absolutePath: path.map(p => p.clone().setVec(Vec.add(p, [x, y]))),
    };
  })
  @local()
  accessor path: PointLocation[] = [];

  @field('Arrow' as PointStyle)
  accessor rearEndpointStyle!: PointStyle;

  @local()
  accessor rotate: number = 0;

  @field()
  accessor rough: boolean | undefined = undefined;

  @field()
  accessor roughness: number = DEFAULT_ROUGHNESS;

  @field()
  accessor source: Connection = {
    position: [0, 0],
  };

  /**
   * The content of the label beside the SOURCE end — a multiplicity, a role
   * name, a qualifier. `undefined` on every connector that has none, which is
   * almost all of them.
   *
   * ### Why four flat fields and not two records
   *
   * A `Y.Text` nested inside a `Y.Map` inside the element's map would not be
   * observed. The bridge that republishes a text edit as an element update is
   * `watchText` in `syncElementFromY`
   * (`packages/framework/std/src/gfx/model/surface/element-model.ts`): it walks
   * the element's OWN `Y.Map`, and subscribes to every top-level value that is
   * `instanceof Y.Text` — the centre `text` gets its observation from there and
   * from nowhere else, which is why `text` carries no `@observe` decorator.
   *
   * Keeping the two end texts as top-level keys therefore buys the exact same
   * observation, for free, on the exact same code path: type into an end label
   * and the connector repaints, on this client and on every peer. A nested
   * record would have needed an `@observe` bridge of its own, a second way of
   * doing the one thing the centre label already does. ADR 0020.
   *
   * ### Absent by default
   *
   * `undefined` means the key is never written into the Y.Map at all (see the
   * `@field()` `init`), so a connector that has no end label serialises
   * byte-identically to one created before these fields existed: no migration,
   * and an older build opens the document as a connector with two keys it does
   * not read.
   */
  @field()
  accessor sourceLabel: Y.Text | undefined = undefined;

  /**
   * The box of the source-end label, in the same absolute coordinates as
   * `labelXYWH`. Absent until something places it — the pure default is
   * `connectorEndLabelBox(path, 'source', size)`.
   */
  @field()
  accessor sourceLabelXYWH: XYWH | undefined = undefined;

  @field()
  accessor stroke: Color = DefaultTheme.connectorColor;

  @field()
  accessor strokeStyle: StrokeStyle = StrokeStyle.Solid;

  @field()
  accessor strokeWidth: number = 4;

  @field()
  accessor target: Connection = {
    position: [0, 0],
  };

  /**
   * The content of the label beside the TARGET end. See `sourceLabel` for why
   * this is a flat `Y.Text` and what its absence guarantees.
   */
  @field()
  accessor targetLabel: Y.Text | undefined = undefined;

  /**
   * The box of the target-end label, in the same absolute coordinates as
   * `labelXYWH`. Absent until something places it — the pure default is
   * `connectorEndLabelBox(path, 'target', size)`.
   */
  @field()
  accessor targetLabelXYWH: XYWH | undefined = undefined;

  /**
   * The content of the label.
   */
  @field()
  accessor text: Y.Text | undefined = undefined;

  @local()
  accessor xywh: SerializedXYWH = '[0,0,0,0]';
}
