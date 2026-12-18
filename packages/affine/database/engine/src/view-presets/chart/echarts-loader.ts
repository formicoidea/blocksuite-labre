/**
 * The only door to Apache ECharts (PRD §6, contract 5): fetched on the first
 * chart drawn, never at import, so a document with no chart pays nothing. The
 * modules are the types' and what they use; a new type adds its chart
 * here. Canvas first; SVG is the comparison §6 asks for, not a default.
 *
 * The narrow interface below is all the view calls: the view tests mock this
 * module and never load ECharts.
 */
import type { MapLayer } from './map-layer.js';
import type { ChartEvent } from './echarts-option.js';

export interface ChartInstance {
  setOption(option: Record<string, unknown>, notMerge?: boolean): void;
  getOption(): unknown;
  convertToPixel(finder: { geoIndex: number }, coordinate: number[]): number[];
  resize(): void;
  dispose(): void;
  dispatchAction(payload: Record<string, unknown>): void;
  // ECharts always reports a series item's index; narrower than ChartEvent.
  on(
    event: 'click' | 'mouseover' | 'mouseout',
    handler: (params: ChartEvent & { dataIndex: number }) => void
  ): void;
}

export type ChartEngine = {
  init(element: HTMLElement): ChartInstance;
  /**
   * The offline world outline (P4), fetched on the first map only and
   * registered once. No tile, no request beyond this bundle's own chunk.
   */
  loadWorldMap(): Promise<ChartWorldMap>;
  openMapLayer?(): Promise<MapLayer>;
};

export type ChartWorldMap = { name: string; credit: string };

async function importChartEngine(): Promise<ChartEngine> {
  const [core, charts, components, renderers, features] = await Promise.all([
    import('echarts/core'),
    import('echarts/charts'),
    import('echarts/components'),
    import('echarts/renderers'),
    import('echarts/features'),
  ]);
  core.use([
    charts.BarChart,
    charts.BoxplotChart,
    charts.ChordChart,
    charts.CustomChart,
    charts.GraphChart,
    charts.LineChart,
    charts.PieChart,
    charts.SankeyChart,
    charts.ScatterChart,
    charts.TreemapChart,
    components.GridComponent,
    components.LegendComponent,
    components.MarkLineComponent,
    components.AriaComponent,
    components.GeoComponent,
    components.TooltipComponent,
    features.LabelLayout,
    renderers.CanvasRenderer,
  ]);
  let worldMap: Promise<ChartWorldMap> | undefined;
  const registerWorldMap = async (): Promise<ChartWorldMap> => {
    const geography = await import('../../core/chart/geography/index.js');
    core.registerMap(
      geography.CHART_MAP_NAME,
      geography.chartWorldMap() as Parameters<typeof core.registerMap>[1]
    );
    return {
      name: geography.CHART_MAP_NAME,
      credit: geography.CHART_MAP_CREDIT,
    };
  };
  return {
    openMapLayer: async () => {
      const { createMapLayer } = await import('./map-layer.js');
      return createMapLayer((name, data) =>
        core.registerMap(name, data as Parameters<typeof core.registerMap>[1])
      );
    },
    loadWorldMap: async () => {
      worldMap ??= registerWorldMap();
      try {
        return await worldMap;
      } catch (error) {
        worldMap = undefined;
        throw error;
      }
    },
    init: element =>
      core.init(element, undefined, {
        renderer: 'canvas',
      }) as unknown as ChartInstance,
  };
}

let loading: Promise<ChartEngine> | undefined;

export async function loadChartEngine(): Promise<ChartEngine> {
  loading ??= importChartEngine();
  try {
    return await loading;
  } catch (error) {
    // A failed fetch (offline, a chunk gone after a deploy) may succeed later.
    loading = undefined;
    throw error;
  }
}
