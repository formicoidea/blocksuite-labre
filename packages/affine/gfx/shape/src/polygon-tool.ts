import {
  CanvasElementType,
  DefaultTool,
  EXCLUDING_MOUSE_OUT_CLASS_LIST,
  type SurfaceBlockComponent,
} from '@labre/affine-block-surface';
import { DefaultTheme, ShapeType, type StrokeStyle } from '@labre/affine-model';
import {
  EditPropsStore,
  TelemetryProvider,
  ThemeProvider,
} from '@labre/affine-shared/services';
import { hasClassNameInList } from '@labre/affine-shared/utils';
import { Bound } from '@labre/global/gfx';
import type { PointerEventState } from '@labre/std';
import { BaseTool, type GfxController } from '@labre/std/gfx';

import { PolygonDrawingOverlay } from './overlay/polygon-drawing-overlay.js';
import {
  closesPolygon,
  storedPolygonOutline,
  tooCloseToLastVertex,
} from './polygon-outline.js';

export type PolygonToolOption = {
  /**
   * Props the activation stamps on the shape the closed outline produces — the
   * same seam `ConnectorTool`'s `role` / `style` options are: a framework arms
   * this tool to draw ITS artefact (a Wardley zone) rather than a plain
   * polygon, so the element is born typed instead of being converted after the
   * fact. Absent for the plain polygon tool, which keeps drawing a shape.
   *
   * Merged BEFORE the geometry: a framework's description of an artefact
   * carries the box and the outline it would have been born with, and the
   * outline the author just drew must win over both.
   */
  props?: Record<string, unknown>;
  /**
   * Called once the element exists, for the placement an element description
   * cannot express — a Wardley zone has to be lowered to just above the map it
   * covers, which depends on what is already on the board.
   */
  onCreated?: (gfx: GfxController, id: string) => void;
};

/**
 * PolygonTool allows users to draw arbitrary polygons by clicking to place
 * vertices on the edgeless canvas. The polygon is finalised by either:
 * - Double-clicking (places the last vertex and finishes)
 * - Clicking near the first vertex (closes the polygon)
 * - Pressing Escape (cancels the current drawing)
 * - Pressing Enter (finishes the polygon if >= 3 vertices)
 *
 * During drawing, a live overlay previews the in-progress polygon including
 * a "rubber band" line from the last placed vertex to the current cursor.
 */
export class PolygonTool extends BaseTool<PolygonToolOption> {
  static override toolName: string = 'polygon';

  /** Placed vertices in model (canvas) coordinates. */
  private _vertices: [number, number][] = [];

  /** Current cursor position in model coordinates, for the rubber-band line. */
  private _cursorPos: [number, number] | null = null;

  /** Whether we are currently in a drawing session. */
  private _isDrawing = false;

  /** Overlay for rendering the in-progress polygon preview. */
  private _drawingOverlay: PolygonDrawingOverlay | null = null;

  private get _surfaceComponent() {
    return this.gfx.surfaceComponent as SurfaceBlockComponent | null;
  }

  constructor(gfx: GfxController) {
    super(gfx);
  }

  override activate() {
    this._reset();
    this._createOverlay();
  }

  override deactivate() {
    this._reset();
    this._removeOverlay();
  }

  override mounted() {
    // Listen for Escape and Enter keys during drawing
    const keydownHandler = (evt: KeyboardEvent) => {
      if (!this.active || !this._isDrawing) return;

      if (evt.key === 'Escape') {
        evt.preventDefault();
        this._cancelDrawing();
      } else if (evt.key === 'Enter') {
        evt.preventDefault();
        this._finishDrawing();
      }
    };

    document.addEventListener('keydown', keydownHandler);
    this.disposable.add(() => {
      document.removeEventListener('keydown', keydownHandler);
    });
  }

  /**
   * Each click places a new vertex. If the click is close to the first
   * vertex and we have >= 3 vertices, the polygon is closed and finalised.
   */
  override click(e: PointerEventState): void {
    // Nothing to draw on a readonly store: no session starts.
    if (this.doc.readonly) return;

    const [mx, my] = this.gfx.viewport.toModelCoord(e.point.x, e.point.y);

    if (!this._isDrawing) {
      // Start a new polygon drawing session
      this._isDrawing = true;
      this._vertices = [[mx, my]];
      this._cursorPos = [mx, my];
      this._updateOverlay();
      return;
    }

    // Thresholds are screen distances: scaled by zoom inside the rules
    // (`polygon-outline.ts`, shared with the editor-free builders).
    const zoom = this.gfx.viewport.zoom;
    if (closesPolygon(this._vertices, [mx, my], zoom)) {
      this._finishDrawing();
      return;
    }
    if (tooCloseToLastVertex(this._vertices, [mx, my], zoom)) return;

    // Place a new vertex
    this._vertices.push([mx, my]);
    this._updateOverlay();
  }

  /**
   * Double-click finishes the polygon, placing the final vertex
   * at the double-click position (if valid).
   */
  override doubleClick(e: PointerEventState): void {
    if (!this._isDrawing) return;

    const [mx, my] = this.gfx.viewport.toModelCoord(e.point.x, e.point.y);

    // Add the final vertex if it's not too close to the last one
    if (
      this._vertices.length > 0 &&
      !tooCloseToLastVertex(this._vertices, [mx, my], this.gfx.viewport.zoom)
    ) {
      this._vertices.push([mx, my]);
    }

    this._finishDrawing();
  }

  /**
   * Track cursor position for the rubber-band preview line.
   */
  override pointerMove(e: PointerEventState): void {
    const [x, y] = this.gfx.viewport.toModelCoord(e.x, e.y);
    this._cursorPos = [x, y];

    if (this._drawingOverlay) {
      this._drawingOverlay.globalAlpha = 1;
    }

    this._updateOverlay();
  }

  override pointerOut(e: PointerEventState): void {
    if (
      e.raw.relatedTarget &&
      hasClassNameInList(
        e.raw.relatedTarget as Element,
        EXCLUDING_MOUSE_OUT_CLASS_LIST
      )
    )
      return;

    if (this._drawingOverlay && !this._isDrawing) {
      this._drawingOverlay.globalAlpha = 0;
      this._surfaceComponent?.refresh();
    }
  }

  /**
   * Prevent default drag behavior while drawing polygon.
   * We consume drag events to avoid interference with the canvas.
   */
  override dragStart(_e: PointerEventState): void {
    // Do nothing - polygon tool uses clicks, not drags
  }

  override dragMove(_e: PointerEventState): void {
    // Do nothing
  }

  override dragEnd(_e: PointerEventState): void {
    // Do nothing
  }

  /**
   * Finish the polygon: compute bounding box, normalize vertices, and create
   * the shape element on the surface.
   */
  private _finishDrawing() {
    // Fewer than three corners, or a degenerate outline (flat box, collinear corners),
    // draws nothing.
    const outline = storedPolygonOutline(this._vertices);
    if (!outline) {
      this._cancelDrawing();
      return;
    }
    // A readonly store takes no write; the outline the author clicked is
    // dropped like a cancelled one.
    if (this.doc.readonly) {
      this._cancelDrawing();
      return;
    }

    const { x, y, w, h } = outline.bound;
    const bound = new Bound(x, y, w, h);

    this.doc.captureSync();

    // The author's last-used polygon style is not read here: the surface's
    // `editProps` middleware merges `shape:polygon` under these props on add,
    // as for every shape tool (`ShapeTool` writes geometry alone), so the
    // geometry still wins. A framework activation retypes the element
    // (`wardleyNode`), which has no last-props key: its preset stays whole.
    // Held by `polygon-last-style.spec.ts` (integration).

    const id = this.gfx.surface!.addElement({
      type: CanvasElementType.SHAPE,
      shapeType: ShapeType.Polygon,
      radius: 0,
      // What the activation asked for, if anything — it may change the element
      // type itself, which is how a framework gets its own artefact out of this
      // gesture. Spread here so the geometry below always wins: the props of a
      // framework artefact describe the shape it would have been born with,
      // outline included, and that outline is exactly what the author just
      // replaced by drawing.
      ...this.activatedOption.props,
      xywh: bound.serialize(),
      vertices: outline.vertices,
      isClosed: true,
      // A drawn outline has no smooth corner yet (the vertex editor adds them).
      smoothFlags: null,
    });

    this.activatedOption.onCreated?.(this.gfx, id);

    this.std.getOptional(TelemetryProvider)?.track('CanvasElementAdded', {
      control: 'canvas:draw',
      page: 'whiteboard editor',
      module: 'toolbar',
      segment: 'toolbar',
      type: CanvasElementType.SHAPE,
      other: {
        shapeName: 'polygon',
      },
    });

    // Select the newly created element and switch to default tool
    const element = this.gfx.getElementById(id);
    if (element) {
      this.controller.setTool(DefaultTool);
      this.gfx.selection.set({
        elements: [element.id],
        editing: false,
      });
    }

    this._reset();
    this._removeOverlay();
  }

  /**
   * Cancel the current drawing session and reset state.
   */
  private _cancelDrawing() {
    this._reset();
    this._updateOverlay();
  }

  /**
   * Reset the drawing state.
   */
  private _reset() {
    this._vertices = [];
    this._cursorPos = null;
    this._isDrawing = false;
  }

  /**
   * Create the overlay for previewing the in-progress polygon.
   */
  private _createOverlay() {
    this._removeOverlay();

    const strokeColor = this._getStrokeColor();
    const fillColor = this._getFillColor();
    const { strokeStyle, strokeWidth } = this._getStrokeProps();

    this._drawingOverlay = new PolygonDrawingOverlay(this.gfx, {
      strokeColor,
      fillColor,
      strokeStyle,
      strokeWidth,
    });
    this._surfaceComponent?.renderer.addOverlay(this._drawingOverlay);
  }

  /**
   * Remove the drawing overlay.
   */
  private _removeOverlay() {
    if (!this._drawingOverlay) return;
    this._drawingOverlay.dispose();
    this._surfaceComponent?.renderer.removeOverlay(this._drawingOverlay);
    this._drawingOverlay = null;
    this._surfaceComponent?.renderer.refresh();
  }

  /**
   * Update the overlay with current vertices and cursor position.
   */
  private _updateOverlay() {
    if (!this._drawingOverlay) return;
    this._drawingOverlay.vertices = this._vertices;
    this._drawingOverlay.cursorPos = this._cursorPos;
    this._drawingOverlay.isDrawing = this._isDrawing;
    this._surfaceComponent?.refresh();
  }

  private _getStrokeColor(): string {
    const shapeName = ShapeType.Polygon;
    const props =
      this.std.get(EditPropsStore).lastProps$.value[`shape:${shapeName}`] ??
      this.std.get(EditPropsStore).lastProps$.value['shape:rect'];

    return this.std
      .get(ThemeProvider)
      .getColorValue(props?.strokeColor, DefaultTheme.shapeStrokeColor, true);
  }

  private _getStrokeProps(): {
    strokeStyle: StrokeStyle;
    strokeWidth: number;
  } {
    const shapeName = ShapeType.Polygon;
    const props =
      this.std.get(EditPropsStore).lastProps$.value[`shape:${shapeName}`] ??
      this.std.get(EditPropsStore).lastProps$.value['shape:rect'];

    return {
      strokeStyle:
        (props?.strokeStyle as StrokeStyle) ?? ('solid' as StrokeStyle),
      strokeWidth: (props?.strokeWidth as number) ?? 4,
    };
  }

  private _getFillColor(): string {
    const shapeName = ShapeType.Polygon;
    const props =
      this.std.get(EditPropsStore).lastProps$.value[`shape:${shapeName}`] ??
      this.std.get(EditPropsStore).lastProps$.value['shape:rect'];

    return this.std
      .get(ThemeProvider)
      .getColorValue(props?.fillColor, DefaultTheme.shapeFillColor, true);
  }
}
