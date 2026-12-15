import {
  EdgelessLegacySlotIdentifier,
  OverlayIdentifier,
} from '@labre/affine-block-surface';
import { ConnectorMode } from '@labre/affine-model';
import type { ConnectorElementModel } from '@labre/affine-model';
import { DisposableGroup } from '@labre/global/disposable';
import type { IVec } from '@labre/global/gfx';
import { getBezierParameters, getBezierPoint, Vec } from '@labre/global/gfx';
import { styleMap, WithDisposable } from '@labre/global/lit';
import {
  type BlockComponent,
  type BlockStdScope,
  stdContext,
  storeContext,
} from '@labre/std';
import { GfxControllerIdentifier, type GfxModel } from '@labre/std/gfx';
import type { Store } from '@labre/store';
import { consume } from '@lit/context';
import { css, html, LitElement, nothing } from 'lit';
import { property, query } from 'lit/decorators.js';
import isEqual from 'lodash-es/isEqual';

import {
  type ConnectionOverlay,
  ConnectorPathGenerator,
  getConnectorSnapOrigin,
} from '../connector-manager';
import { resolveConnectorDragPoint } from '../connector-snap.js';
import {
  moveOrthogonalSegment,
  type OrthogonalPorts,
  orthogonalSegments,
  readOrthogonalRoute,
  segmentAxis,
  shortenOrthogonalSegment,
} from '../orthogonal-route.js';

const SIZE = 12;
const HALF_SIZE = SIZE / 2;

/**
 * A segment shorter than this on screen gets no handle: the handle would cover
 * the segment it moves, and the stubs next to a shape are usually this short.
 */
const SEGMENT_HANDLE_MIN_LENGTH = 3 * SIZE;

export class EdgelessConnectorHandle extends WithDisposable(LitElement) {
  static override styles = css`
    .line-controller {
      position: absolute;
      width: ${SIZE}px;
      height: ${SIZE}px;
      box-sizing: border-box;
      border-radius: 50%;
      border: 2px solid var(--affine-text-emphasis-color);
      background-color: var(--affine-background-primary-color);
      cursor: pointer;
      z-index: 10;
      pointer-events: all;
      /**
       * Fix: pointerEvent stops firing after a short time.
       * When a gesture is started, the browser intersects the touch-action values of the touched element and its ancestors,
       * up to the one that implements the gesture (in other words, the first containing scrolling element)
       * https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action
       */
      touch-action: none;
    }
    .line-controller-hidden {
      display: none;
    }
    .segment-handle[data-axis='horizontal'] {
      cursor: ns-resize;
    }
    .segment-handle[data-axis='vertical'] {
      cursor: ew-resize;
    }
  `;

  private _lastZoom = 1;

  get connectionOverlay() {
    return this.std.get(OverlayIdentifier('connection')) as ConnectionOverlay;
  }

  get gfx() {
    return this.std.get(GfxControllerIdentifier);
  }

  get slots() {
    return this.std.get(EdgelessLegacySlotIdentifier);
  }

  private _bindEvent() {
    this._disposables.addFromEvent(this._startHandler, 'pointerdown', e => {
      this._capPointerDown(e, 'source');
    });
    this._disposables.addFromEvent(this._endHandler, 'pointerdown', e => {
      this._capPointerDown(e, 'target');
    });
    this._disposables.add(() => {
      this.connectionOverlay.clear();
      this._curveHandleDisposables.dispose();
    });
    // The segment handles sit on the drawn path, which the watcher recomputes
    // in a microtask after anything moves (a bound shape, an undo, a peer):
    // the `connector` property itself never changes, so nothing else would
    // repaint them. Bound here, not in `firstUpdated`, because the endpoint
    // drags rebuild `_disposables` and call this again.
    const surface = this.gfx.surface;
    if (surface) {
      this._disposables.add(
        surface.elementUpdated.subscribe(({ id, props }) => {
          if (id === this.connector.id && 'path' in props) {
            this.requestUpdate();
          }
        })
      );
    }
  }

  private _curveHandleDisposables = new DisposableGroup();

  /**
   * Binds a pointerdown handler to the curve midpoint handle so the user
   * can drag it to set a custom control point.  The dragged position is
   * stored as an absolute IVec on `connector.curveControlPoint` via @field().
   *
   * Called after every render; previous listeners are cleaned up first.
   */
  private _bindCurveMidpointEvents() {
    this._curveHandleDisposables.dispose();
    this._curveHandleDisposables = new DisposableGroup();

    const el = this.shadowRoot?.querySelector(
      '.curve-midpoint'
    ) as HTMLElement | null;
    if (!el) return;

    this._curveHandleDisposables.addFromEvent(
      el,
      'pointerdown',
      (e: PointerEvent) => {
        e.stopPropagation();
        this._startCurveMidpointDrag(e);
      }
    );
  }

  /**
   * Handles the full drag lifecycle (pointerdown → pointermove → pointerup)
   * for the curve midpoint handle.  On each move the pointer position is
   * converted to absolute model coordinates and written to
   * `connector.curveControlPoint`.  The entire drag is grouped as a single
   * undo entry via `doc.captureSync()` on pointerup (same pattern as
   * endpoint drags).
   */
  private _startCurveMidpointDrag(_startEvent: PointerEvent) {
    const { gfx, connector, slots, _disposables } = this;
    // The `@field()` setter below writes the Y.Map with no readonly check of
    // its own: a drag started here would write (#855).
    if (this.doc.readonly) return;

    slots.elementResizeStart.next();

    _disposables.addFromEvent(document, 'pointermove', (e: PointerEvent) => {
      // Convert client coordinates to absolute model coordinates
      const modelPoint: IVec = gfx.viewport.toModelCoordFromClientCoord([
        e.clientX,
        e.clientY,
      ]);

      // Store the absolute control point on the model (persisted via @field)
      connector.curveControlPoint = modelPoint;
      this.requestUpdate();
    });

    _disposables.addFromEvent(document, 'pointerup', () => {
      this.doc.captureSync();
      _disposables.dispose();
      this._disposables = new DisposableGroup();
      this._bindEvent();
      slots.elementResizeEnd.next();
    });
  }

  override updated() {
    this._bindCurveMidpointEvents();
  }

  /**
   * Slides one segment of an elbowed connector perpendicular to itself
   * (ADR 0059). The path the gesture works on is the one drawn at pointerdown:
   * every move recomputes the route from it, so the pointer can come back to
   * where it started and leave nothing behind.
   *
   * One gesture, one undo step: captured before, the route stashed during the
   * drag (transient, never written to the document per move), popped once at
   * the end — the stash/pop the resize and rotate handlers use. A click that
   * does not move writes nothing.
   */
  private _startSegmentDrag(e: PointerEvent, index: number) {
    e.stopPropagation();
    const { gfx, connector, doc, slots } = this;
    if (doc.readonly) return;

    const path = connector.absolutePath.map(p => [p[0], p[1]] as IVec);
    if (index + 1 >= path.length) return;
    const axis = segmentAxis(path[index], path[index + 1]);
    if (!axis) return;

    const origin = gfx.viewport.toModelCoordFromClientCoord([
      e.clientX,
      e.clientY,
    ]);
    const initial = connector.orthogonalRoute;
    const ports = this._ports();

    doc.captureSync();
    connector.stash('orthogonalRoute');
    slots.elementResizeStart.next();

    const drag = new DisposableGroup();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      drag.dispose();
      // Turned read-only mid-drag: put the stashed value back, so the pop
      // below finds nothing to write.
      if (doc.readonly) connector.orthogonalRoute = initial;
      // Inside a store transaction: `pop` writes the Y.Map directly, and
      // only a write carrying the store's origin is tracked by the undo
      // manager — the interaction manager wraps its own resize end the same
      // way. Outside one, the undo step would be the PREVIOUS gesture.
      doc.transact(() => connector.pop('orthogonalRoute'));
      doc.captureSync();
      slots.elementResizeEnd.next();
    };

    drag.addFromEvent(document, 'pointermove', (event: PointerEvent) => {
      if (doc.readonly) return;
      const point = gfx.viewport.toModelCoordFromClientCoord([
        event.clientX,
        event.clientY,
      ]);
      const offset =
        axis === 'horizontal' ? point[1] - origin[1] : point[0] - origin[0];
      connector.orthogonalRoute =
        moveOrthogonalSegment(path, index, offset, ports) ?? initial;
    });
    drag.addFromEvent(document, 'pointerup', finish);
    drag.addFromEvent(document, 'pointercancel', finish);
    // Torn down mid-drag (the selection changed under the pointer): still
    // end the gesture, or the stash would shadow the stored route for good.
    this._disposables.add(finish);
  }

  /** The side each end leaves its shape through, as the router draws it. */
  private _ports(): OrthogonalPorts {
    const { gfx } = this;
    return ConnectorPathGenerator.orthogonalPorts(
      this.connector,
      id => gfx.getElementById(id) as GfxModel | null
    );
  }

  /**
   * A double-click on a segment handle shortens the detour that segment makes
   * between its two neighbours to one corner (ADR 0059,
   * `shortenOrthogonalSegment`). Its two clicks were two segment drags that
   * did not move, and wrote nothing.
   *
   * One gesture, one undo step; nothing written on a read-only store, nor when
   * there is no detour. Stopped here: the canvas must not read it as its own
   * double-click, which opens the connector's label editor — the pointerdowns
   * never reach it already (the drag stops them), this closes the native one.
   */
  private _shortenSegment(e: MouseEvent, index: number) {
    e.stopPropagation();
    e.preventDefault();
    const { connector, doc } = this;
    if (doc.readonly || connector.mode !== ConnectorMode.Orthogonal) return;

    const path = connector.absolutePath.map(p => [p[0], p[1]] as IVec);
    const bends = shortenOrthogonalSegment(path, index, this._ports());
    if (!bends) return;

    // No bend left: the straight line is the automatic route's, so the key
    // goes — when there is a readable one to remove; an unreadable value is
    // then left as it is. When bends remain, they replace whatever is stored,
    // an unreadable value included.
    const stored = readOrthogonalRoute(connector);
    if (bends.length === 0) {
      if (!stored) return;
      doc.captureSync();
      connector.clearField('orthogonalRoute');
      return;
    }
    if (stored && isEqual(stored, bends)) return;
    doc.captureSync();
    this.gfx.updateElement(connector, { orthogonalRoute: bends });
  }

  private _renderSegmentHandles(zoom: number) {
    const { connector } = this;
    if (connector.mode !== ConnectorMode.Orthogonal || this.doc.readonly) {
      return nothing;
    }

    const path = connector.path.map(p => [p[0], p[1]] as IVec);
    return orthogonalSegments(path)
      .filter(segment => segment.length * zoom >= SEGMENT_HANDLE_MIN_LENGTH)
      .map(segment => {
        const screenPoint = Vec.subScalar(
          Vec.mul(segment.midpoint, zoom),
          HALF_SIZE
        );
        const style = {
          transform: `translate3d(${screenPoint[0]}px,${screenPoint[1]}px,0)`,
        };
        return html`<div
          class="line-controller segment-handle"
          data-axis=${segment.axis}
          data-segment=${segment.index}
          style=${styleMap(style)}
          @pointerdown=${(e: PointerEvent) =>
            this._startSegmentDrag(e, segment.index)}
          @dblclick=${(e: MouseEvent) => this._shortenSegment(e, segment.index)}
        ></div>`;
      });
  }

  private _capPointerDown(e: PointerEvent, connection: 'target' | 'source') {
    const { gfx, connector, slots, _disposables } = this;
    e.stopPropagation();
    // Every move writes `connector[connection]` through its `@field()`
    // setter, which does not check readonly itself (#855). Checked before the
    // resize slot, so a refused gesture does not open one it never closes.
    if (this.doc.readonly) return;
    slots.elementResizeStart.next();
    const otherSide = connection === 'source' ? 'target' : 'source';
    _disposables.addFromEvent(document, 'pointermove', e => {
      const point = gfx.viewport.toModelCoordFromClientCoord([e.x, e.y]);
      const otherSideId = connector[otherSide].id;

      // Shift snaps the dragged end to 15 degree steps around the other end
      // (#843). The other end is resolved on every move, not at pointerdown:
      // a peer may move its element mid-drag. Only the dragged end is written,
      // so a typed connector keeps its direction (ADR 0010).
      const snap = resolveConnectorDragPoint({
        origin: e.shiftKey
          ? getConnectorSnapOrigin(connector, otherSide, id =>
              gfx.getElementById(id)
            )
          : undefined,
        point,
        shift: e.shiftKey,
      });

      if (snap.snapped) {
        // a snapped end is a free point: no element binding, no highlight
        this.connectionOverlay.clear();
        connector[connection] = { position: snap.point };
      } else {
        connector[connection] = this.connectionOverlay.renderConnector(
          point,
          otherSideId ? [otherSideId] : []
        );
      }
      this.requestUpdate();
    });

    _disposables.addFromEvent(document, 'pointerup', () => {
      this.doc.captureSync();
      _disposables.dispose();
      this._disposables = new DisposableGroup();
      this._bindEvent();
      slots.elementResizeEnd.next();
    });
  }

  override firstUpdated() {
    const { gfx } = this;
    const { viewport } = gfx;

    this._lastZoom = viewport.zoom;
    viewport.viewportUpdated.subscribe(() => {
      if (viewport.zoom !== this._lastZoom) {
        this._lastZoom = viewport.zoom;
        this.requestUpdate();
      }
    });

    this._bindEvent();
  }

  private _renderCurveMidpointHandle(zoom: number) {
    const { path } = this.connector;
    if (this.connector.mode !== ConnectorMode.Curve || path.length < 2) {
      return nothing;
    }

    const bezierParams = getBezierParameters(path);
    const midpoint = getBezierPoint(bezierParams, 0.5);
    if (!midpoint) return nothing;

    const screenPoint = Vec.subScalar(Vec.mul(midpoint, zoom), HALF_SIZE);
    const style = {
      transform: `translate3d(${screenPoint[0]}px,${screenPoint[1]}px,0)`,
    };

    return html`
      <div
        class="line-controller curve-midpoint"
        style=${styleMap(style)}
      ></div>
    `;
  }

  override render() {
    const { gfx } = this;
    // path is relative to the element's xywh
    const { path } = this.connector;
    if (!path || path.length < 2) return nothing;

    const zoom = gfx.viewport.zoom;
    const startPoint = Vec.subScalar(Vec.mul(path[0], zoom), HALF_SIZE);
    const endPoint = Vec.subScalar(
      Vec.mul(path[path.length - 1], zoom),
      HALF_SIZE
    );
    const startStyle = {
      transform: `translate3d(${startPoint[0]}px,${startPoint[1]}px,0)`,
    };
    const endStyle = {
      transform: `translate3d(${endPoint[0]}px,${endPoint[1]}px,0)`,
    };
    return html`
      <div
        class="line-controller line-start"
        style=${styleMap(startStyle)}
      ></div>
      <div class="line-controller line-end" style=${styleMap(endStyle)}></div>
      ${this._renderCurveMidpointHandle(zoom)}
      ${this._renderSegmentHandles(zoom)}
    `;
  }

  @query('.line-end')
  private accessor _endHandler!: HTMLDivElement;

  @query('.line-start')
  private accessor _startHandler!: HTMLDivElement;

  @property({ attribute: false })
  accessor connector!: ConnectorElementModel;

  @consume({
    context: storeContext,
  })
  accessor doc!: Store;

  @property({ attribute: false })
  accessor edgeless!: BlockComponent;

  @consume({
    context: stdContext,
  })
  accessor std!: BlockStdScope;
}
