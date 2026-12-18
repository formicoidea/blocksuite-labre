/** A local host supplies five readings to the editor's own chart and toolbar.
 * Reloading resets the document. No hosted database is read or written. */
import '../../style.css';

import {
  DatabaseBlockDataSource,
  DatabaseDataSourceProvider,
} from '@labre/affine/blocks/database';
import type { DatabaseBlockModel } from '@labre/affine/model';
import { Text } from '@labre/affine/store';
import { TestWorkspace } from '@labre/affine/store/test';
import type { ChartReadings } from '@labre/affine-database-engine';
import type { ChartViewData } from '@labre/affine-database-engine/view-presets';
import type { TestAffineEditorContainer } from '@labre/integration-test';
import { effects } from '@labre/integration-test/effects';
import { getTestStoreManager } from '@labre/integration-test/store';
import { getTestViewManager } from '@labre/integration-test/view';

effects();

const SOURCE = 'stock';
const PERIODS = ['01', '08', '15', '22', '29'].map(day => ({
  id: day,
  position: Date.parse(`2026-12-${day}T12:00:00Z`),
}));
const STOCKS = [
  { title: 'Stock A', values: [2, 8, 4, 9, 6] },
  { title: 'Stock B', values: [9, 3, 7, 0, 8] },
  { title: 'Stock C', values: [6, 4, null, 7, 2] },
];
let quantityId: string;
const observations = new Map<string, readonly (number | null)[]>();
const workspace = new TestWorkspace({ id: 'p3-courbes' });
workspace.storeExtensions = getTestStoreManager().get('store');
workspace.start();
workspace.meta.initialize();
const doc = workspace.createDoc('stocks');
const store = doc.getStore();
doc.load(() => {
  const page = store.addBlock('affine:page', {
    title: new Text('Stocks · Décembre 2026'),
  });
  store.addBlock('affine:surface', {}, page);
  const note = store.addBlock('affine:note', {}, page);
  const block = store.addBlock(
    'affine:database',
    {
      title: new Text('Stocks'),
      externalSourceId: SOURCE,
    },
    note
  );
  const source = new DatabaseBlockDataSource(
    store.getModelById(block) as DatabaseBlockModel
  );
  const propertyId = source.propertyAdd('end', {
    name: 'Quantité',
    type: 'number',
  });
  if (!propertyId) throw new Error('Missing numeric property');
  quantityId = propertyId;
  const chart = source.viewManager.viewAdd('chart', 'Courbes par fiche');
  source.viewDataUpdate<ChartViewData>(chart, () => ({
    chart: {
      version: 1,
      type: 'line',
      axis: { kind: 'readings' },
      measure: { operation: 'sum', propertyId },
      splitByRow: true,
      threshold: { value: 5.5, label: 'Alerte', accent: 'red' },
    },
  }));
  for (const { title, values } of STOCKS) {
    const row = store.addBlock(
      'affine:paragraph',
      { text: new Text(title) },
      block
    );
    observations.set(row, values);
    source.cellValueChange(row, propertyId, values.at(-1));
  }
  source.dispose();
});
store.resetHistory();

const history: ChartReadings = {
  status: 'ready',
  sourceId: SOURCE,
  revision: 1,
  axis: { kind: 'absolute', timeZone: 'Europe/Paris' },
  periods: PERIODS,
  value: (period, row, property) => {
    const values = observations.get(row);
    if (!values) return;
    if (property !== quantityId) return null;
    return values[PERIODS.findIndex(p => p.id === period)];
  },
};

const editor = document.createElement(
  'affine-editor-container'
) as TestAffineEditorContainer;
editor.doc = store;
editor.pageSpecs = [
  ...getTestViewManager().get('page'),
  {
    setup: di => {
      di.override(DatabaseDataSourceProvider, () => ({
        createDataSource: (model, init) =>
          Object.assign(new DatabaseBlockDataSource(model, init), {
            chartReadings: () => history,
          }),
      }));
    },
  },
];
document.body.append(editor);
