import type { ChartInstance } from './echarts-loader.js';
import { equalEarth } from './equal-earth.js';

export const MAP_ID = 'labre-geo';
export const ZOOM_LIMITS = { min: 1, max: 256 };
const ZOOM_STEP = 2;
const PIXELS_PER_LINE = 16;
const PIXELS_PER_STEP = 100;
const QUARTER_TURN = 90;
const PROJECTED_SPAN = equalEarth.project([QUARTER_TURN, 0])[0];
type Viewport = Pick<ChartInstance, 'setOption' | 'getOption'>;
type MapViewport = Viewport & Pick<ChartInstance, 'convertToPixel'>;

export function currentView(instance: Viewport) {
  const options = instance.getOption() as {
    geo?: { zoom?: number; center?: [number, number] }[];
  };
  return options.geo?.[0];
}

function bounded(zoom: number) {
  return Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, zoom));
}

/** A geoRoam dispatch alone moves only the dots without the native drag.
 * Merge the viewport to update both layers, keeping the centre on button zoom. */
export function navigateMap(
  instance: Viewport,
  action: 'in' | 'out' | 'reset',
  home: { center: [number, number]; zoom: number } = { center: [0, 0], zoom: 1 }
) {
  if (action === 'reset') {
    instance.setOption({ geo: { id: MAP_ID, ...home } });
    return;
  }
  const zoom = currentView(instance)?.zoom ?? 1;
  const next = action === 'in' ? zoom * ZOOM_STEP : zoom / ZOOM_STEP;
  instance.setOption({ geo: { id: MAP_ID, zoom: bounded(next) } });
}

/** ECharts stores the geo centre in projected units. Calibrate on the
 * equator to account for letterboxing, pan, resize and the actual zoom.
 * Using screen deltas also works when the pointer lies outside the globe. */
function zoomAt(instance: MapViewport, factor: number, x: number, y: number) {
  const { zoom = 1, center = [0, 0] } = currentView(instance) ?? {};
  const next = bounded(zoom * factor);
  if (next === zoom) return;
  const pixel = (lng: number) =>
    Number(instance.convertToPixel({ geoIndex: 0 }, [lng, 0])[0]);
  const span = pixel(QUARTER_TURN) - pixel(0);
  if (!(span > 0)) return;
  const offset = ((1 - zoom / next) * PROJECTED_SPAN) / span;
  instance.setOption({
    geo: {
      id: MAP_ID,
      zoom: next,
      center: [center[0] + x * offset, center[1] + y * offset],
    },
  });
}

type Gesture = Event & { scale?: number; clientX?: number; clientY?: number };

/** Chromium/Firefox encode pinch as a Ctrl-wheel. WebKit sends gesture
 * events. Leave unmodified two-finger scrolling to the document. */
export function attachMapZoom(
  host: HTMLElement,
  instance: MapViewport,
  onChange?: () => void,
  bottom = 0
) {
  const controller = new AbortController();
  const options = { passive: false, signal: controller.signal };
  let frame: number | undefined;
  let factor = 1;
  let previousScale: number | undefined;
  let pointer: Gesture;
  const schedule = (event: Gesture, change: number) => {
    if (!Number.isFinite(change) || change <= 0) return;
    event.preventDefault();
    event.stopPropagation();
    pointer = event;
    factor *= change;
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      const rect = host.getBoundingClientRect();
      const dx =
        pointer.clientX === undefined
          ? 0
          : pointer.clientX - rect.left - rect.width / 2;
      const dy =
        pointer.clientY === undefined
          ? 0
          : pointer.clientY - rect.top - rect.height / 2;
      const change = factor;
      factor = 1;
      if (rect.width && rect.height)
        zoomAt(
          instance,
          change,
          (dx * host.clientWidth) / rect.width,
          (dy * host.clientHeight) / rect.height + bottom / 2
        );
      onChange?.();
    });
  };
  // Native geo roam writes the new centre as the pointer moves. Once it
  // settles, refresh the visible administrative boundaries as well.
  if (onChange) {
    // zrender can finish the drag on the document outside this canvas.
    const pointers = new Set<number>();
    const capture = { signal: controller.signal, capture: true };
    host.addEventListener(
      'pointerdown',
      event => pointers.add(event.pointerId),
      capture
    );
    const finish = (event: PointerEvent) => {
      if (pointers.delete(event.pointerId) && !pointers.size) onChange();
    };
    host.ownerDocument.addEventListener('pointerup', finish, capture);
    host.ownerDocument.addEventListener('pointercancel', finish, capture);
  }
  host.addEventListener(
    'wheel',
    event => {
      if (!event.ctrlKey || !event.deltaY || previousScale !== undefined)
        return;
      const unit =
        [1, PIXELS_PER_LINE, host.clientHeight][event.deltaMode] ?? 1;
      schedule(event, ZOOM_STEP ** ((-event.deltaY * unit) / PIXELS_PER_STEP));
    },
    options
  );
  host.addEventListener(
    'gesturestart',
    (event: Gesture) => {
      previousScale = event.scale || 1;
      event.preventDefault();
      event.stopPropagation();
    },
    options
  );
  host.addEventListener(
    'gesturechange',
    (event: Gesture) => {
      if (previousScale && event.scale) {
        schedule(event, event.scale / previousScale);
        previousScale = event.scale;
      }
    },
    options
  );
  host.addEventListener(
    'gestureend',
    () => {
      previousScale = undefined;
    },
    options
  );
  return () => {
    controller.abort();
    if (frame !== undefined) cancelAnimationFrame(frame);
  };
}
