import { type DomRenderer, TextUtils } from '@labre/affine-block-surface';
import { textDecorationLine } from '@labre/affine-gfx-text';
import {
  type ConnectorElementModel,
  ConnectorMode,
  DefaultTheme,
  type PointStyle,
} from '@labre/affine-model';
import { PointLocation, SVGPathBuilder } from '@labre/global/gfx';

import { paintedCentreLabelXYWH } from '../../text/label-box.js';
import { DEFAULT_ARROW_SIZE, HOLLOW_HEAD_FILL } from '../utils.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The outline width of a hollow head, in the marker's own `viewBox` units.
 *
 * Pinned rather than inherited. A marker declares `markerUnits="strokeWidth"`
 * and a `0 0 20 20` viewBox mapped onto `markerWidth`, so one viewBox unit is
 * already a fixed fraction of the connector's `strokeWidth` — the outline
 * scales with the line without this attribute existing, and `1` is exactly the
 * SVG default the solid heads get implicitly today. Nothing changes visually.
 *
 * It is set only on the hollow heads because they are the only ones where the
 * value is observable: a solid head paints `fill` and `stroke` in the same
 * colour, so its outline is invisible either way. On a hollow head the outline
 * IS the head. Leaving it to a default that a future `stroke-width` on the
 * `<svg>`, the `<defs>`, or the marker itself would override means the UML
 * heads could silently thicken or vanish; the solid twins would not notice.
 */
const HOLLOW_HEAD_STROKE_WIDTH = 1;

interface PathBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Which of a connector's three captions a retained `<div>` belongs to.
 *
 * `center` is the connector's own name; `source` / `target` are the end labels
 * (ADR 0020). Keyed rather than indexed so a connector that gains a target
 * label does not renumber the node the centre one is already using.
 */
type LabelSlot = 'center' | 'source' | 'target';

const LABEL_SLOTS: readonly LabelSlot[] = ['center', 'source', 'target'];

type RetainedConnectorDom = {
  defs: SVGDefsElement;
  labels: Partial<Record<LabelSlot, HTMLDivElement>>;
  path: SVGPathElement;
  svg: SVGSVGElement;
};

/**
 * The nodes a connector host already owns, kept across renders. Rebuilding the
 * whole `<svg>` subtree on every frame allocated one element per connector per
 * pan, zoom or drag; the attributes are cheap to overwrite in place.
 */
const retainedConnectorDom = new WeakMap<HTMLElement, RetainedConnectorDom>();

function calculatePathBounds(path: PointLocation[]): PathBounds {
  if (path.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }

  let minX = path[0][0];
  let minY = path[0][1];
  let maxX = path[0][0];
  let maxY = path[0][1];

  for (const point of path) {
    minX = Math.min(minX, point[0]);
    minY = Math.min(minY, point[1]);
    maxX = Math.max(maxX, point[0]);
    maxY = Math.max(maxY, point[1]);
  }

  return { minX, minY, maxX, maxY };
}

function createConnectorPath(
  points: PointLocation[],
  mode: ConnectorMode
): string {
  if (points.length < 2) return '';

  const pathBuilder = new SVGPathBuilder();
  pathBuilder.moveTo(points[0][0], points[0][1]);

  if (mode === ConnectorMode.Curve) {
    // Use bezier curves
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      pathBuilder.curveTo(
        prev.absOut[0],
        prev.absOut[1],
        curr.absIn[0],
        curr.absIn[1],
        curr[0],
        curr[1]
      );
    }
  } else {
    // Use straight lines
    for (let i = 1; i < points.length; i++) {
      pathBuilder.lineTo(points[i][0], points[i][1]);
    }
  }

  return pathBuilder.build();
}

/**
 * Exported for `src/__tests__/endpoint-style.unit.spec.ts`: the hollow heads are
 * defined by the fact that `fill` and `stroke` differ, which is only observable
 * on the marker node this builds.
 */
export function createArrowMarker(
  id: string,
  style: PointStyle,
  color: string,
  strokeWidth: number,
  isStart: boolean = false
): SVGMarkerElement {
  const marker = document.createElementNS(SVG_NS, 'marker');
  const size = DEFAULT_ARROW_SIZE * (strokeWidth / 2);

  marker.id = id;
  marker.setAttribute('viewBox', '0 0 20 20');
  marker.setAttribute('refX', isStart ? '20' : '0');
  marker.setAttribute('refY', '10');
  marker.setAttribute('markerWidth', String(size));
  marker.setAttribute('markerHeight', String(size));
  marker.setAttribute('orient', 'auto');
  marker.setAttribute('markerUnits', 'strokeWidth');

  // No `default`, as on the canvas side: an unknown persisted `PointStyle`
  // yields an empty marker rather than a wrong head.
  switch (style) {
    case 'Arrow': {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute(
        'd',
        isStart ? 'M 20 5 L 10 10 L 20 15 Z' : 'M 0 5 L 10 10 L 0 15 Z'
      );
      path.setAttribute('fill', color);
      path.setAttribute('stroke', color);
      marker.append(path);
      break;
    }
    case 'Triangle': {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute(
        'd',
        isStart ? 'M 20 7 L 12 10 L 20 13 Z' : 'M 0 7 L 8 10 L 0 13 Z'
      );
      path.setAttribute('fill', color);
      path.setAttribute('stroke', color);
      marker.append(path);
      break;
    }
    case 'TriangleHollow': {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute(
        'd',
        isStart ? 'M 20 7 L 12 10 L 20 13 Z' : 'M 0 7 L 8 10 L 0 13 Z'
      );
      path.setAttribute('fill', HOLLOW_HEAD_FILL);
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', String(HOLLOW_HEAD_STROKE_WIDTH));
      marker.append(path);
      break;
    }
    case 'Circle': {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', '10');
      circle.setAttribute('cy', '10');
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', color);
      circle.setAttribute('stroke', color);
      marker.append(circle);
      break;
    }
    case 'Diamond': {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', 'M 10 6 L 14 10 L 10 14 L 6 10 Z');
      path.setAttribute('fill', color);
      path.setAttribute('stroke', color);
      marker.append(path);
      break;
    }
    case 'DiamondHollow': {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', 'M 10 6 L 14 10 L 10 14 L 6 10 Z');
      path.setAttribute('fill', HOLLOW_HEAD_FILL);
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', String(HOLLOW_HEAD_STROKE_WIDTH));
      marker.append(path);
      break;
    }
  }

  return marker;
}

function clearRetainedConnectorDom(element: HTMLElement) {
  retainedConnectorDom.delete(element);
  element.replaceChildren();
}

function getRetainedConnectorDom(element: HTMLElement): RetainedConnectorDom {
  const existing = retainedConnectorDom.get(element);

  if (existing) {
    return existing;
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.style.position = 'absolute';
  svg.style.overflow = 'visible';
  svg.style.pointerEvents = 'none';

  const defs = document.createElementNS(SVG_NS, 'defs');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');

  svg.append(defs, path);
  element.replaceChildren(svg);

  const retained: RetainedConnectorDom = {
    svg,
    defs,
    path,
    labels: {},
  };
  retainedConnectorDom.set(element, retained);

  return retained;
}

function getOrCreateLabelElement(
  retained: RetainedConnectorDom,
  slot: LabelSlot
) {
  const existing = retained.labels[slot];
  if (existing) {
    return existing;
  }

  const label = document.createElement('div');
  // Appended after the `<svg>` rather than inserted directly behind it, so the
  // three captions land in slot order instead of in reverse creation order.
  // Every one of them is absolutely positioned, so document order is a
  // debugging convenience, not a layout decision.
  (retained.svg.parentElement ?? retained.svg).append(label);
  retained.labels[slot] = label;

  return label;
}

/**
 * The text and box one slot paints, or `null` when that caption is absent.
 *
 * The DOM twin of `paintedLabels` on the canvas side: same three slots, same
 * `labelStyle` shared by all three, so the two renderers cannot disagree about
 * what a connector is showing.
 */
function labelContent(model: ConnectorElementModel, slot: LabelSlot) {
  if (slot === 'center') {
    const xywh = paintedCentreLabelXYWH(model);
    return xywh ? { text: model.text?.toString() ?? '', xywh } : null;
  }

  const xywh = model.endLabelXYWH(slot);
  return model.hasEndLabel(slot) && xywh
    ? { text: model.endLabelText(slot)?.toString() ?? '', xywh }
    : null;
}

function renderConnectorLabel(
  model: ConnectorElementModel,
  retained: RetainedConnectorDom,
  renderer: DomRenderer,
  zoom: number,
  slot: LabelSlot
) {
  const content = labelContent(model, slot);

  if (!content) {
    retained.labels[slot]?.remove();
    delete retained.labels[slot];
    return;
  }

  const [lx, ly, lw, lh] = content.xywh;
  const {
    labelStyle: {
      color,
      fontSize,
      fontWeight,
      fontStyle,
      fontFamily,
      textAlign,
      textDecoration,
    },
  } = model;

  const labelElement = getOrCreateLabelElement(retained, slot);
  labelElement.style.position = 'absolute';
  labelElement.style.left = `${lx * zoom}px`;
  labelElement.style.top = `${ly * zoom}px`;
  labelElement.style.width = `${lw * zoom}px`;
  labelElement.style.height = `${lh * zoom}px`;
  labelElement.style.pointerEvents = 'none';
  labelElement.style.overflow = 'hidden';
  labelElement.style.display = 'flex';
  labelElement.style.alignItems = 'center';
  labelElement.style.justifyContent =
    textAlign === 'center'
      ? 'center'
      : textAlign === 'right'
        ? 'flex-end'
        : 'flex-start';

  // Style the text
  labelElement.style.color = renderer.getColorValue(
    color,
    DefaultTheme.black,
    true
  );
  labelElement.style.fontSize = `${fontSize * zoom}px`;
  labelElement.style.fontWeight = fontWeight;
  labelElement.style.fontStyle = fontStyle;
  labelElement.style.fontFamily = TextUtils.wrapFontFamily(fontFamily);
  labelElement.style.textAlign = textAlign;
  labelElement.style.textDecorationLine = textDecorationLine(textDecoration);
  labelElement.style.lineHeight = '1.2';
  labelElement.style.whiteSpace = 'pre-wrap';
  labelElement.style.wordWrap = 'break-word';

  // Add text content
  labelElement.textContent = content.text;
}

/**
 * Renders a ConnectorElementModel to a given HTMLElement using DOM/SVG.
 * This function is intended to be registered via the DomElementRendererExtension.
 *
 * @param model - The connector element model containing rendering properties.
 * @param element - The HTMLElement to apply the connector's styles to.
 * @param renderer - The main DOMRenderer instance, providing access to viewport and color utilities.
 */
export const connectorDomRenderer = (
  model: ConnectorElementModel,
  element: HTMLElement,
  renderer: DomRenderer
): void => {
  const { zoom } = renderer.viewport;
  const {
    mode,
    path: points,
    strokeStyle,
    frontEndpointStyle,
    rearEndpointStyle,
    strokeWidth,
    stroke,
  } = model;

  // Early return if no path points
  if (!points || points.length < 2) {
    clearRetainedConnectorDom(element);
    return;
  }

  const retained = getRetainedConnectorDom(element);

  // Calculate bounds for the SVG viewBox
  const pathBounds = calculatePathBounds(points);
  const padding = Math.max(strokeWidth * 2, 20); // Add padding for arrows
  const svgWidth = (pathBounds.maxX - pathBounds.minX + padding * 2) * zoom;
  const svgHeight = (pathBounds.maxY - pathBounds.minY + padding * 2) * zoom;
  const offsetX = pathBounds.minX - padding;
  const offsetY = pathBounds.minY - padding;

  const { defs, path, svg } = retained;
  svg.style.position = 'absolute';
  svg.style.left = `${offsetX * zoom}px`;
  svg.style.top = `${offsetY * zoom}px`;
  svg.style.width = `${svgWidth}px`;
  svg.style.height = `${svgHeight}px`;
  svg.style.overflow = 'visible';
  svg.style.pointerEvents = 'none';
  svg.setAttribute('viewBox', `0 0 ${svgWidth / zoom} ${svgHeight / zoom}`);

  const strokeColor = renderer.getColorValue(
    stroke,
    DefaultTheme.connectorColor,
    true
  );

  // Create markers for endpoints
  const markers: SVGMarkerElement[] = [];
  let startMarkerId = '';
  let endMarkerId = '';

  if (frontEndpointStyle !== 'None') {
    startMarkerId = `start-marker-${model.id}`;
    markers.push(
      createArrowMarker(
        startMarkerId,
        frontEndpointStyle,
        strokeColor,
        strokeWidth,
        true
      )
    );
  }

  if (rearEndpointStyle !== 'None') {
    endMarkerId = `end-marker-${model.id}`;
    markers.push(
      createArrowMarker(
        endMarkerId,
        rearEndpointStyle,
        strokeColor,
        strokeWidth,
        false
      )
    );
  }

  defs.replaceChildren(...markers);

  // Adjust points relative to the SVG coordinate system
  const adjustedPoints = points.map(point => {
    const adjustedPoint = new PointLocation([
      point[0] - offsetX,
      point[1] - offsetY,
    ]);
    if (point.absIn) {
      adjustedPoint.in = [
        point.absIn[0] - offsetX - adjustedPoint[0],
        point.absIn[1] - offsetY - adjustedPoint[1],
      ];
    }
    if (point.absOut) {
      adjustedPoint.out = [
        point.absOut[0] - offsetX - adjustedPoint[0],
        point.absOut[1] - offsetY - adjustedPoint[1],
      ];
    }
    return adjustedPoint;
  });

  // ponytail: the DOM renderer (behind `enable_dom_renderer`, off by default)
  // draws a `bump` / `gap` connector flat (ADR 0060). Upgrade: build `d` from
  // `crossingPlanOf` + `traceConnectorCrossingPlan` with an SVG-path sink (curves
  // included), and repaint
  // on the same crossing watcher as the canvas.
  const pathData = createConnectorPath(adjustedPoints, mode);
  path.setAttribute('d', pathData);
  path.setAttribute('stroke', strokeColor);
  path.setAttribute('stroke-width', String(strokeWidth));
  if (strokeStyle === 'dash') {
    path.setAttribute('stroke-dasharray', '12,12');
  } else {
    path.removeAttribute('stroke-dasharray');
  }
  if (startMarkerId) {
    path.setAttribute('marker-start', `url(#${startMarkerId})`);
  } else {
    path.removeAttribute('marker-start');
  }
  if (endMarkerId) {
    path.setAttribute('marker-end', `url(#${endMarkerId})`);
  } else {
    path.removeAttribute('marker-end');
  }

  // Set element size and position
  element.style.width = `${model.w * zoom}px`;
  element.style.height = `${model.h * zoom}px`;
  element.style.overflow = 'visible';
  element.style.pointerEvents = 'none';

  // Render each caption that is present — the centre name and the two end
  // labels — and drop the node of any that is not.
  for (const slot of LABEL_SLOTS) {
    renderConnectorLabel(model, retained, renderer, zoom, slot);
  }
};
