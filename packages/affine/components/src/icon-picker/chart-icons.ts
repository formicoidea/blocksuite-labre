import {
  ChartPanelIcon,
  MapPanelIcon,
  NumberIcon,
} from '@blocksuite/icons/lit';
import { html, nothing, svg, type TemplateResult } from 'lit';

import type { IconFactory, PickerIcon } from './icon-data.js';

// Shared by the stand-alone picker and chart views. Opening a document with
// a chart glyph only needs Lit, never the database or the ECharts bundle.
const glyph =
  (body: TemplateResult<2>): IconFactory =>
  ({ width = '1em', height = '1em', style } = {}) =>
    html`<svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width=${width}
      height=${height}
      style=${style || nothing}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      ${body}
    </svg>`;

export const chartGlyphs = {
  number: NumberIcon,
  pie: ChartPanelIcon,
  map: MapPanelIcon,
  bar: glyph(svg`<path d="M3.75 20.25h16.5" />
      <rect fill="currentColor" stroke="none" x="5" y="12" width="3.25" height="6.5" rx="1" />
      <rect fill="currentColor" stroke="none" x="10.375" y="4.5" width="3.25" height="14" rx="1" />
      <rect fill="currentColor" stroke="none" x="15.75" y="8.5" width="3.25" height="10" rx="1" />`),
  'bar-horizontal': glyph(svg`<path d="M3.75 3.75v16.5" />
      <rect fill="currentColor" stroke="none" x="5.5" y="5" width="6.5" height="3.25" rx="1" />
      <rect fill="currentColor" stroke="none" x="5.5" y="10.375" width="14" height="3.25" rx="1" />
      <rect fill="currentColor" stroke="none" x="5.5" y="15.75" width="10" height="3.25" rx="1" />`),
  line: glyph(svg`<path d="M3.75 3.75v16.5h16.5" />
      <path d="M7 15.5l3.5-5 3 3 6-7" />`),
  boxplot: glyph(svg`<path d="M16.75 7.5h3.5M3.75 7.5h4.5M12.75 4.75v5.5" />
      <rect x="8.25" y="4.75" width="8.5" height="5.5" rx="1" />
      <path d="M14.25 16.5h3.5M4.75 16.5h3M11 13.75v5.5" />
      <rect x="7.75" y="13.75" width="6.5" height="5.5" rx="1" />`),
  donut: glyph(svg`<path stroke-width="3.5" stroke-linecap="butt"
        d="M18.894 13.215A7 7 0 1 1 10.785 5.106" />
      <path stroke-width="3.5" stroke-linecap="butt"
        d="M13.215 5.106A7 7 0 0 1 18.894 10.785" />`),
  treemap:
    glyph(svg`<rect fill="currentColor" stroke="none" x="3.5" y="3.5" width="9" height="10" rx="1.5" />
      <rect fill="currentColor" stroke="none" x="3.5" y="15" width="9" height="5.5" rx="1.5" />
      <rect fill="currentColor" stroke="none" x="14" y="3.5" width="6.5" height="7" rx="1.5" />
      <rect fill="currentColor" stroke="none" x="14" y="12" width="6.5" height="8.5" rx="1.5" />`),
  scatter: glyph(svg`<path d="M3.75 3.75v16.5h16.5" />
      <circle fill="currentColor" stroke="none" cx="8.25" cy="15.25" r="1.75" />
      <circle fill="currentColor" stroke="none" cx="11.5" cy="10.5" r="1.75" />
      <circle fill="currentColor" stroke="none" cx="15.5" cy="13.5" r="1.75" />
      <circle fill="currentColor" stroke="none" cx="17.5" cy="7" r="1.75" />`),
  quadrant: glyph(svg`<path d="M12 3.75v16.5M3.75 12h16.5" />
      <circle fill="currentColor" stroke="none" cx="7.5" cy="7.5" r="1.75" />
      <circle fill="currentColor" stroke="none" cx="16.5" cy="8" r="1.75" />
      <circle fill="currentColor" stroke="none" cx="8" cy="16.5" r="1.75" />
      <circle fill="currentColor" stroke="none" cx="16" cy="16" r="1.75" />`),
  'map-clusters':
    glyph(svg`<circle fill="currentColor" stroke="none" cx="9.5" cy="9" r="5.5" />
      <circle fill="currentColor" stroke="none" cx="17" cy="15.5" r="3.25" />
      <circle fill="currentColor" stroke="none" cx="7.5" cy="18.5" r="2" />`),
  'map-pies': glyph(svg`<circle cx="8.5" cy="9" r="4.75" />
      <path fill="currentColor" stroke="none" d="M8.5 9V4.25a4.75 4.75 0 0 1 4.114 7.125z" />
      <circle cx="16.5" cy="16" r="3.75" />
      <path fill="currentColor" stroke="none" d="M16.5 16v-3.75a3.75 3.75 0 0 1 3.248 5.625z" />`),
  sankey:
    glyph(svg`<rect fill="currentColor" stroke="none" x="3.5" y="7" width="2.5" height="10" rx="1" />
      <rect fill="currentColor" stroke="none" x="18" y="3.5" width="2.5" height="5.5" rx="1" />
      <rect fill="currentColor" stroke="none" x="18" y="14" width="2.5" height="6.5" rx="1" />
      <path fill="currentColor" fill-opacity=".5" stroke="none"
        d="M6.75 7C12 7 12 3.5 17.25 3.5V9C12 9 12 11.5 6.75 11.5zM6.75 12.5C12 12.5 12 14 17.25 14v6.5C12 20.5 12 17 6.75 17z" />`),
  graph: glyph(svg`<path stroke-width="1.25"
        d="M12 4.5l4.408 13.568M12 4.5L4.867 9.682M19.133 9.682L7.592 18.068M4.867 9.682l11.541 8.386M19.133 9.682l-2.725 8.386" />
      <circle fill="currentColor" stroke="none" cx="12" cy="4.5" r="2.25" />
      <circle fill="currentColor" stroke="none" cx="19.133" cy="9.682" r="2.25" />
      <circle fill="currentColor" stroke="none" cx="16.408" cy="18.068" r="2.25" />
      <circle fill="currentColor" stroke="none" cx="7.592" cy="18.068" r="2.25" />
      <circle fill="currentColor" stroke="none" cx="4.867" cy="9.682" r="2.25" />`),
  chord: glyph(svg`<path stroke-width="2.5" stroke-linecap="butt"
        d="M13.389 4.122A8 8 0 0 1 19.518 14.736M18.128 17.142A8 8 0 0 1 5.872 17.142M4.482 14.736A8 8 0 0 1 10.611 4.122" />
      <path d="M17.41 8.875Q12 12 12 18.25M6.59 8.875Q12 12 12 18.25M6.59 8.875Q12 12 17.41 8.875" />`),
} satisfies Record<string, IconFactory>;

// Names are persisted in documents. Keep the existing ids for the three
// editor glyphs, even when the words shown in the chart menu change.
const labels: Record<keyof typeof chartGlyphs, [string, ...string[]]> = {
  number: ['Number', 'nombre', 'indicateur', 'chiffre', 'kpi'],
  bar: [
    'ChartBar',
    'barres verticales',
    'bar chart',
    'histogramme',
    'colonnes',
  ],
  'bar-horizontal': [
    'ChartBarHorizontal',
    'barres horizontales',
    'horizontal bar',
  ],
  line: ['ChartLine', 'courbes', 'ligne', 'line chart', 'evolution'],
  boxplot: [
    'ChartBoxplot',
    'boite a moustaches',
    'boites a moustaches',
    'box plot',
    'quartiles',
  ],
  donut: ['ChartDonut', 'anneau', 'doughnut'],
  pie: ['ChartPanel', 'secteurs', 'camembert', 'pie chart', 'panel'],
  treemap: ['ChartTreemap', 'carte proportionnelle', 'surfaces', 'tree map'],
  scatter: ['ChartScatter', 'nuage de points', 'dispersion', 'scatter plot'],
  quadrant: ['ChartQuadrant', 'quadrants', 'matrice', 'matrix'],
  map: ['MapPanel', 'carte de points', 'geographie', 'point map', 'panel'],
  'map-clusters': [
    'ChartMapClusters',
    'carte de groupes',
    'carte agregee',
    'carte de volumes',
    'points agreges',
    'bulles',
    'volumes',
    'cluster map',
  ],
  'map-pies': [
    'ChartMapPies',
    'carte de secteurs',
    'carte en secteurs',
    'carte de camemberts',
    'pie map',
  ],
  sankey: ['ChartSankey', 'diagramme de sankey', 'flux', 'flow'],
  graph: [
    'ChartGraph',
    'graphe circulaire',
    'reseau',
    'relations',
    'network graph',
    'circular graph',
  ],
  chord: ['ChartChord', 'diagramme en cordes', 'relations', 'chord diagram'],
};

export const chartPickerIcons = (): PickerIcon[] =>
  (Object.keys(labels) as Array<keyof typeof chartGlyphs>).map(variant => {
    const [name, ...words] = labels[variant];
    return {
      name,
      render: chartGlyphs[variant],
      keywords: [
        'charts',
        'diagrammes',
        'graphiques',
        name.toLowerCase(),
        variant,
        ...words,
      ],
    };
  });
