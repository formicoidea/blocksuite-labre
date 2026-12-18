import type { ChromeWording } from '@labre/affine-shared/services';

export const MAP_DATA_WORDINGS = {
  zero: [
    'com.labre.data-view.chart.geography.zero',
    'All area totals are zero. Open the data table to see the values.',
  ],
  dense: [
    'com.labre.data-view.chart.geography.dense',
    'This level has too many groups. The previous breakdown is still shown.',
  ],
  limit: [
    'com.labre.data-view.chart.geography.limit',
    'Showing the {{count}} largest visible pies. Zoom in for more detail or open the full data table.',
  ],
  unmapped: [
    'com.labre.data-view.chart.geography.unmapped',
    'No matching geographic area',
  ],
  outside: [
    'com.labre.data-view.chart.geography.outside',
    'Outside the selected area',
  ],
  area: ['com.labre.data-view.chart.geography.area', 'Geographic area'],
  breakdown: [
    'com.labre.data-view.chart.geography.breakdown',
    '{{area}}, {{category}}',
  ],
  count: [
    'com.labre.data-view.chart.geography.count',
    'Each row counts once in its area.',
  ],
  weight: [
    'com.labre.data-view.chart.geography.weight',
    'Area totals use {{property}}.',
  ],
  borders: [
    'com.labre.data-view.chart.geography.borders',
    'Boundaries are approximate. Areas without subdivisions retain their country totals.',
  ],
} as const satisfies Record<string, ChromeWording>;
