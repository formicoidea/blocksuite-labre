import {
  levelForZoom,
  type Extent,
  type Meridian,
} from '../../core/chart/geography/scale.js';
import type {
  ChartResult,
  MapDisplay,
  MapGeography,
} from '../../core/chart/types.js';
import type { ChartSettings } from './define.js';
import type { ChartEngine, ChartInstance } from './echarts-loader.js';
import {
  allMapPies,
  MAP_LEGEND_SPACE,
  MAX_PIES,
  visiblePies,
  zoneRadius,
  type MapPie,
} from './echarts-map.js';
import type { MapLayer } from './map-layer.js';
import { currentView } from './map-navigation.js';
import {
  footprint,
  fitMap,
  homeExtent,
  mapScale,
  type MapArea,
  type MapSize,
  type MapViewport,
  visibleExtent,
} from './map-viewport.js';

type Ready = Extract<ChartResult, { status: 'ready' | 'empty' }>;
type Settings = Extract<ChartSettings, { type: 'map' }>;
const MARK_MARGIN = 36;
const IDENTITY: MapViewport = { center: [0, 0], zoom: 1 };

function sizeOf(host: HTMLElement, bottom: number) {
  return {
    width: host.clientWidth,
    height: Math.max(0, host.clientHeight - bottom),
  };
}

/** Persisted settings describe what to draw. Fit, zoom and pan belong only
 * to this instance. Never refit on a pan, hover, legend action or menu. */
export class MapSession {
  private scope = '';
  private layer?: MapLayer;
  private disposed = false;
  private manual = false;
  private manyPies = false;
  private marks: Pick<MapPie, 'center' | 'total'>[] = [];
  private radius?: number;
  private zoneRadius() {
    return zoneRadius(
      this.marks,
      this.meridian,
      mapScale(this.size) * this.view.zoom
    );
  }
  private size: MapSize = { width: 0, height: 0 };
  private display?: MapDisplay;
  private view = IDENTITY;
  private initial = IDENTITY;
  private margin = 0;
  private version = 0;
  private area?: MapArea;
  private initialBounds?: Extent;
  private meridian: Meridian = 0;
  private level?: Ready['mapLevel'];

  private get detail() {
    return {
      meridian: this.meridian,
      level: this.level,
      scopeId: this.display?.zoneId,
    };
  }

  get revision() {
    return this.version;
  }
  get home() {
    return this.initial;
  }
  get bottom() {
    return this.margin;
  }
  get drawnArea() {
    return this.area;
  }

  dispose() {
    this.disposed = true;
    this.layer?.dispose();
  }

  resize(host: HTMLElement) {
    const { width, height } = sizeOf(host, this.margin);
    if (
      !width ||
      !height ||
      (width === this.size.width && height === this.size.height)
    )
      return false;
    this.version++;
    return true;
  }

  /** A change of data footprint resets a previous automatic zoom step.
   * For groups only the bounds of contributing *rows* are stable across levels. */
  updateScope(settings: Settings, result: Ready) {
    const scope = JSON.stringify([
      settings.latitudeId,
      settings.longitudeId,
      settings.mapDisplay,
      result.mapBounds ?? footprint(result.points),
    ]);
    if (this.scope === scope) return false;
    this.scope = scope;
    this.manual = false;
    this.display = settings.mapDisplay;
    return true;
  }

  move(
    instance: ChartInstance,
    reset: boolean,
    changeLevel: (level: MapGeography['level']) => void
  ) {
    const { zoom = 1, center = [0, 0] } = currentView(instance) ?? {};
    const previous = this.view;
    if (
      !reset &&
      zoom === previous.zoom &&
      center[0] === previous.center[0] &&
      center[1] === previous.center[1]
    )
      return false;
    this.view = reset ? this.initial : { zoom, center: [center[0], center[1]] };
    this.manual = !reset;
    if (
      this.display &&
      this.display.mode !== 'points' &&
      (!this.display.level || this.display.level === 'auto') &&
      (reset || zoom !== previous.zoom)
    ) {
      if (reset) changeLevel('auto');
      else {
        const requested = levelForZoom(zoom);
        const rank = { continent: 0, country: 1, region: 2 };
        // At home the level describes the data, whereas a gesture describes
        // a viewport. Never coarsen on zoom-in or refine on zoom-out.
        const delta = rank[requested] - rank[this.level ?? 'continent'];
        if (delta * (zoom - previous.zoom) > 0) changeLevel(requested);
      }
    }
    if (
      !this.manyPies &&
      (zoom === previous.zoom || this.radius === this.zoneRadius()) &&
      !this.layer?.changes(this.view, this.size, this.detail)
    )
      return false;
    this.version++;
    return true;
  }

  async prepare(
    engine: ChartEngine,
    host: HTMLElement,
    result: Ready,
    settings: Settings
  ) {
    const { mapDisplay } = settings;
    if (!this.layer && engine.openMapLayer) {
      const layer = await engine.openMapLayer().catch(() => undefined);
      if (this.disposed || this.layer) layer?.dispose();
      else this.layer = layer;
    }
    if (this.disposed) return;
    const pies = mapDisplay?.mode === 'pies' ? allMapPies(result.points) : [];
    this.margin =
      pies.length && settings.legend !== false ? MAP_LEGEND_SPACE : 0;
    this.size = sizeOf(host, this.margin);
    const zone = mapDisplay?.zoneId;
    this.level = result.mapLevel;
    const first = result.points.find(p => (p.value ?? 0) > 0)?.zone;
    const single =
      first && result.points.every(p => !p.value || p.zone?.id === first.id);
    // A selected country should show its subregions, even if its data is
    // currently concentrated in one city. Avoid spanning empty dependencies.
    const scope = zone || (single ? first.id : undefined);
    if (!this.manual) {
      const extent = homeExtent(
        result.points,
        result.mapBounds,
        scope && this.layer ? this.layer.zoneBounds(scope) : undefined,
        !!this.layer
      );
      this.initialBounds = extent.bounds;
      this.meridian = extent.meridian;
    }
    // A resize preserves a manual pan, but Reset always fits the new frame.
    this.initial = fitMap(this.size, this.initialBounds);
    if (!this.manual) this.view = this.initial;
    this.manyPies = pies.length > MAX_PIES;
    this.area = this.manyPies
      ? {
          bounds: visibleExtent(this.view, this.size, MARK_MARGIN),
          meridian: this.meridian,
        }
      : undefined;
    const visible = visiblePies(pies, this.area);
    const limited = visible.length > MAX_PIES;
    this.marks =
      mapDisplay?.mode === 'clusters'
        ? result.points.flatMap(point =>
            point.coordinates && point.value && point.value > 0
              ? [{ center: point.coordinates, total: point.value }]
              : []
          )
        : visible.slice(0, MAX_PIES);
    this.radius = this.zoneRadius();
    const map =
      this.layer?.render(this.view, this.size, this.detail) ??
      (await engine.loadWorldMap().catch(() => undefined));
    return {
      map,
      mapViewport: this.view,
      mapArea: this.area,
      mapRadius: this.radius,
      mapMeridian: this.meridian,
      mapDisplay,
      limited,
    };
  }
}
