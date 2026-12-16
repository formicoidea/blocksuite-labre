/** A local host gives the editor's own chart views a project portfolio, its
 * readings and a rights-filtered relation host. Reloading resets the
 * document. No hosted database is read or written. */
import '../../style.css';

import {
  DatabaseBlockDataSource,
  DatabaseDataSourceProvider,
  hostedRelationColumnConfig,
  type RelationHost,
  selectOptionColors,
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
import { signal } from '@preact/signals-core';

import {
  CATEGORIES,
  DIRECTIONS,
  latest,
  PHASES,
  type Project,
  PROJECTS,
  READINGS,
  SOURCE,
  SOURCE_TITLE,
} from './fixture.js';

effects();
// The Labre app registers the relation column the same way.
DatabaseBlockDataSource.externalProperties.value = [hostedRelationColumnConfig];

const REVIEW_THRESHOLD = 400;
const ids = {} as Record<
  | 'budget'
  | 'duration'
  | 'value'
  | 'spent'
  | 'category'
  | 'direction'
  | 'phase'
  | 'dependsOn',
  string
>;
const projectOf = new Map<string, Project>();
const titleOf = new Map<string, string>();

const workspace = new TestWorkspace({ id: 'p3-graphiques' });
workspace.storeExtensions = getTestStoreManager().get('store');
workspace.start();
workspace.meta.initialize();
const doc = workspace.createDoc('portefeuille');
const store = doc.getStore();
doc.load(() => {
  const page = store.addBlock('affine:page', {
    title: new Text('Portefeuille de transformation · Décembre 2026'),
  });
  store.addBlock('affine:surface', {}, page);
  const note = store.addBlock('affine:note', {}, page);
  const block = store.addBlock(
    'affine:database',
    { title: new Text(SOURCE_TITLE), externalSourceId: SOURCE },
    note
  );
  const source = new DatabaseBlockDataSource(
    store.getModelById(block) as DatabaseBlockModel
  );
  const add = (name: string, type: string) => {
    const id = source.propertyAdd('end', { name, type });
    if (!id) throw new Error(`Missing ${type} property`);
    return id;
  };
  const select = (name: string, labels: Record<string, string>) => {
    const id = add(name, 'select');
    source.propertyDataSet(id, {
      options: Object.entries(labels).map(([option, value], i) => ({
        id: option,
        value,
        color: selectOptionColors[i % selectOptionColors.length]?.color,
      })),
    });
    return id;
  };
  ids.category = select('Catégorie', CATEGORIES);
  ids.direction = select('Direction', DIRECTIONS);
  ids.phase = select('Phase', PHASES);
  ids.budget = add('Budget (k€)', 'number');
  ids.spent = add('Consommé (k€)', 'number');
  ids.duration = add('Durée (semaines)', 'number');
  ids.value = add('Valeur métier', 'number');
  ids.dependsOn = add('Dépend de', 'relation');
  source.propertyDataSet(ids.dependsOn, { sourceId: SOURCE });

  const rowOf = new Map<string, string>();
  PROJECTS.forEach(project => {
    const row = store.addBlock(
      'affine:paragraph',
      { text: new Text(project.title) },
      block
    );
    rowOf.set(project.key, row);
    projectOf.set(row, project);
    titleOf.set(row, project.title);
  });
  projectOf.forEach((project, row) => {
    const cells: [string, unknown][] = [
      [ids.category, project.category],
      [ids.direction, project.direction],
      [ids.phase, latest(project.phases)],
      [ids.budget, project.budget],
      [ids.spent, latest(project.spent)],
      [ids.duration, project.duration],
      [ids.value, project.value],
      [
        ids.dependsOn,
        {
          links: project.dependsOn.map(key => ({
            docId: rowOf.get(key) ?? key,
          })),
        },
      ],
    ];
    cells.forEach(([property, value]) =>
      source.cellValueChange(row, property, value)
    );
  });

  source.viewManager.viewAdd('table', 'Projets');
  const sum = (propertyId: string) => ({
    operation: 'sum' as const,
    propertyId,
  });
  const views: [string, NonNullable<ChartViewData['chart']>][] = [
    [
      'Budget par catégorie',
      {
        version: 1,
        type: 'pie',
        groupBy: ids.category,
        sort: 'descending',
        measure: sum(ids.budget),
      },
    ],
    [
      'Budget par direction et catégorie',
      {
        version: 1,
        type: 'treemap',
        groupBy: ids.direction,
        subGroupBy: ids.category,
        measure: sum(ids.budget),
      },
    ],
    [
      'Durée et budget',
      { version: 1, type: 'scatter', xId: ids.duration, yId: ids.budget },
    ],
    [
      'Effort et valeur',
      { version: 1, type: 'quadrant', xId: ids.duration, yId: ids.value },
    ],
    [
      'Dispersion des budgets',
      {
        version: 1,
        type: 'boxplot',
        groupBy: ids.category,
        propertyId: ids.budget,
      },
    ],
    [
      'Réseau des dépendances',
      { version: 1, type: 'graph', relationId: ids.dependsOn },
    ],
    [
      'Cordes des dépendances',
      { version: 1, type: 'chord', relationId: ids.dependsOn },
    ],
    [
      'Budget des directions vers les catégories',
      {
        version: 1,
        type: 'sankey',
        fromId: ids.direction,
        toId: ids.category,
        measure: sum(ids.budget),
      },
    ],
    [
      'Passages de phase',
      {
        version: 1,
        type: 'sankey',
        stageId: ids.phase,
        measure: { operation: 'count-all' },
      },
    ],
    [
      'Consommé par projet',
      {
        version: 1,
        type: 'line',
        axis: { kind: 'readings' },
        splitByRow: true,
        measure: sum(ids.spent),
        threshold: {
          value: REVIEW_THRESHOLD,
          label: 'Revue budgétaire',
          accent: 'red',
        },
      },
    ],
  ];
  views.forEach(([name, chart]) => {
    const view = source.viewManager.viewAdd('chart', name);
    source.viewDataUpdate<ChartViewData>(view, () => ({ chart }));
  });
  source.dispose();
});
store.resetHistory();

/** Index of a reading where the row is a member, or undefined outside it. */
function memberAt(readingId: string, rowId: string) {
  const project = projectOf.get(rowId);
  const index = READINGS.findIndex(reading => reading.id === readingId);
  if (!project || project.phases[index] == null) return;
  return { project, index };
}

const readings: ChartReadings = {
  status: 'ready',
  sourceId: SOURCE,
  revision: 1,
  axis: { kind: 'absolute', timeZone: 'Europe/Paris' },
  periods: READINGS,
  temporalPropertyIds: [ids.phase, ids.spent],
  category: (readingId, rowId, propertyId) => {
    const member = memberAt(readingId, rowId);
    if (!member) return;
    if (propertyId !== ids.phase) return null;
    return member.project.phases[member.index];
  },
  value: (readingId, rowId, propertyId) => {
    const member = memberAt(readingId, rowId);
    if (!member) return;
    if (propertyId !== ids.spent) return null;
    return member.project.spent[member.index];
  },
};

// Rights: the reader sees every row of the portfolio and nothing else. The
// denied project of the fixture is linked but never listed nor titled.
const readable = signal([...titleOf].map(([id, title]) => ({ id, title })));
const relationHost: RelationHost = {
  sources$: signal([{ id: SOURCE, title: SOURCE_TITLE }]),
  currentSourceId: SOURCE,
  rows$: sourceId => (sourceId === SOURCE ? readable : signal([])),
  title$: docId => signal(titleOf.get(docId)),
  properties$: () => signal([]),
  // The bench has no page to open: a chip or a point opens nothing.
  openRow: () => {},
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
            chartReadings: () => readings,
            relationHost,
          }),
      }));
    },
  },
];
document.body.append(editor);
