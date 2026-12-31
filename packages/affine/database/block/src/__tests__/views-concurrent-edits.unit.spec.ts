/**
 * Two people edit the views of one database at the same time. The views were
 * written as one whole array, whatever changed in them.
 *
 * What it would have caught:
 * - one of two settings of a view lost (a column frozen by one person while
 *   the other resizes it);
 * - a setting lost because a view was added, moved or deleted meanwhile;
 * - a view a peer added, or that an undo brought back, then edited: the
 *   change was stored, but the screen kept the old view (store
 *   `nested-props-notify.unit.spec.ts`);
 * - a view shown twice once two people had moved it, whose hidden copy came
 *   back when the shown one was deleted, or kept a later edit to itself;
 * - a stored document with such a copy rewritten by being opened;
 * - a stored shape an older release does not read: one plain map per view,
 *   the same as when the array was rewritten.
 */
import {
  type DatabaseBlockModel,
  DatabaseBlockSchemaExtension,
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import { FeatureFlagService } from '@labre/affine-shared/services';
import { Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { expect, test } from 'vitest';
import {
  applyUpdate,
  Array as YArray,
  encodeStateAsUpdate,
  Map as YMap,
} from 'yjs';

import { DatabaseBlockDataSource } from '../data-source.js';

type StoredView = {
  id: string;
  name?: string;
  frozenThrough?: string | null;
  columns?: { id: string; width?: number }[];
};

const extensions = [
  RootBlockSchemaExtension,
  NoteBlockSchemaExtension,
  DatabaseBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  FeatureFlagService,
];

const workspaceOf = () =>
  new TestWorkspace({
    id: 'views',
    idGenerator: createAutoIncrementIdGenerator(),
  });

function twoPeople() {
  const workspace = workspaceOf();
  workspace.meta.initialize();
  const doc = workspace.createDoc('doc');
  doc.load();
  const store = doc.getStore({ extensions });
  const page = store.addBlock('affine:page', { title: new Text('Page') });
  const note = store.addBlock('affine:note', {}, page);
  const id = store.addBlock('affine:database', {}, note);
  store.updateBlock(store.getModelById(id)!, {
    views: ['one', 'two'].map(view => ({
      id: view,
      name: view,
      mode: 'table',
      columns: [
        { id: 'title', width: 200 },
        { id: 'status', width: 120 },
      ],
      filter: { type: 'group', op: 'and', conditions: [] },
      header: { titleColumn: 'title', iconColumn: 'type' },
    })),
  });

  const other = workspaceOf();
  applyUpdate(other.doc, encodeStateAsUpdate(workspace.doc));
  const otherDoc = other.getDoc('doc')!;
  applyUpdate(otherDoc.spaceDoc, encodeStateAsUpdate(doc.spaceDoc));
  otherDoc.load();
  const people = [store, otherDoc.getStore({ extensions })].map(mine => {
    const model = mine.getModelById<DatabaseBlockModel>(id)!;
    return {
      model,
      source: new DatabaseBlockDataSource(model),
      views: () =>
        JSON.parse(JSON.stringify(model.props.views)) as StoredView[],
    };
  });
  const exchange = () => {
    const [mine, theirs] = [doc.spaceDoc, otherDoc.spaceDoc].map(y =>
      encodeStateAsUpdate(y)
    );
    applyUpdate(doc.spaceDoc, theirs!, 'remote');
    applyUpdate(otherDoc.spaceDoc, mine!, 'remote');
    expect(people[0]!.views()).toEqual(people[1]!.views());
  };
  return { alice: people[0]!, bob: people[1]!, exchange };
}

type Person = ReturnType<typeof twoPeople>['alice'];

const freeze = ({ source }: Person) =>
  source.viewDataUpdate('one', () => ({ frozenThrough: 'status' }) as object);
const resize = ({ source }: Person) =>
  source.viewDataUpdate(
    'one',
    data =>
      ({
        columns: (data as StoredView).columns!.map(column =>
          column.id === 'status' ? { ...column, width: 300 } : column
        ),
      }) as object
  );

const one = (person: Person) => {
  const found = person.views().filter(({ id }) => id === 'one');
  expect(found).toHaveLength(1);
  return found[0]!;
};

test('one freezes a view while the other resizes its column', () => {
  const { alice, bob, exchange } = twoPeople();
  freeze(alice);
  resize(bob);
  exchange();
  for (const person of [alice, bob]) {
    expect(one(person).frozenThrough).toBe('status');
    expect(one(person).columns![1]!.width).toBe(300);
    expect(person.views()).toHaveLength(2);
  }
});

test.each<[string, (person: Person) => void, string[]]>([
  [
    'adds a view',
    ({ source }) =>
      source.viewDataAdd({ id: 'new', name: 'new', mode: 'table' }),
    ['one', 'two', 'new'],
  ],
  [
    'moves another view',
    ({ source }) => source.viewDataMoveTo('two', { before: true, id: 'one' }),
    ['two', 'one'],
  ],
  [
    'deletes another view',
    ({ source }) => source.viewDataDelete('two'),
    ['one'],
  ],
])('one freezes a view while the other %s', (_, gesture, views) => {
  const { alice, bob, exchange } = twoPeople();
  freeze(alice);
  gesture(bob);
  exchange();
  expect(one(alice).frozenThrough).toBe('status');
  expect(alice.views().map(({ id }) => id)).toEqual(views);
});

/** The view as the screen reads it: the data source's signal. */
const shown = ({ source }: Person, id: string) =>
  source.viewDataGet(id) as StoredView | undefined;

test('a view the other added shows its later edits, whoever makes them', () => {
  const { alice, bob, exchange } = twoPeople();
  bob.source.viewDataAdd({ id: 'new', name: 'new', mode: 'table' });
  exchange();
  const rename = ({ source }: Person, name: string) =>
    source.viewDataUpdate('new', () => ({ name }));
  rename(alice, 'by alice');
  expect(shown(alice, 'new')?.name).toBe('by alice');
  exchange();
  expect(shown(bob, 'new')?.name).toBe('by alice');
  rename(bob, 'by bob');
  exchange();
  expect(shown(alice, 'new')?.name).toBe('by bob');
});

test('a deleted view brought back by an undo shows its later edits', () => {
  const { alice, bob, exchange } = twoPeople();
  alice.source.viewDataDelete('one');
  expect(shown(alice, 'one')).toBeUndefined();
  alice.model.store.undo();
  alice.model.store.captureSync();
  freeze(alice);
  expect(shown(alice, 'one')?.frozenThrough).toBe('status');
  exchange();
  resize(bob);
  exchange();
  for (const person of [alice, bob])
    expect(shown(person, 'one')?.columns?.[1]?.width).toBe(300);
});

const ids = ({ source }: Person) =>
  source.viewDataList$.value.map(({ id }) => id);
const storedIds = (person: Person) => person.views().map(({ id }) => id);
const move = ({ source }: Person, id: string, position: 'start' | 'end') =>
  source.viewDataMoveTo(id, position);

/** Three views, "one" moved by both at once: to the end, and after "two". */
function movedByBoth() {
  const people = twoPeople();
  const { alice, bob, exchange } = people;
  alice.source.viewDataAdd({ id: 'three', name: 'three', mode: 'table' });
  exchange();
  move(alice, 'one', 'end');
  bob.source.viewDataMoveTo('one', { before: false, id: 'two' });
  exchange();
  return people;
}

test('a view moved by both at once stays one view, at one place', () => {
  const { alice, bob } = movedByBoth();
  // Two copies are stored, which nothing but a write may tidy.
  for (const person of [alice, bob]) {
    expect(storedIds(person)).toEqual(['two', 'one', 'three', 'one']);
    expect(ids(person)).toEqual(['two', 'one', 'three']);
    expect(person.source.viewManager.views$.value).toEqual(ids(person));
  }
});

test.each<[string, (person: Person) => void, string[]]>([
  ['edited', freeze, ['two', 'one', 'three']],
  ['moved', person => move(person, 'one', 'start'), ['one', 'two', 'three']],
  ['deleted', ({ source }) => source.viewDataDelete('one'), ['two', 'three']],
])('a view stored twice is %s as one', (_, gesture, expected) => {
  const { alice, bob, exchange } = movedByBoth();
  gesture(alice);
  exchange();
  for (const person of [alice, bob]) {
    expect(ids(person)).toEqual(expected);
    expect(storedIds(person)).toEqual(expected);
  }
});

test('a view stored twice and tidied by both at once is not lost', () => {
  const { alice, bob, exchange } = movedByBoth();
  freeze(alice);
  resize(bob);
  exchange();
  expect(storedIds(alice)).toEqual(['two', 'one', 'three']);
  expect(one(bob).frozenThrough).toBe('status');
  expect(one(bob).columns![1]!.width).toBe(300);
});

test('a mini-app view stored twice keeps its content until it is deleted', () => {
  const { alice, bob, exchange } = twoPeople();
  const { model, source } = alice;
  model.store.transact(() => {
    const miniAppRef = model.addMiniAppContent('{}', 'import');
    source.viewDataAdd({
      id: 'app',
      name: 'app',
      mode: 'mini-app',
      miniAppRef,
    } as Parameters<typeof source.viewDataAdd>[0]);
  });
  exchange();
  move(alice, 'app', 'start');
  move(bob, 'app', 'start');
  exchange();
  const contents = () => Object.keys(model.props.miniAppContents ?? {});
  expect(alice.views()).toHaveLength(4);
  move(alice, 'app', 'end');
  expect(storedIds(alice)).toEqual(['one', 'two', 'app']);
  expect(contents()).toHaveLength(1);
  source.viewDataDelete('app');
  expect(contents()).toHaveLength(0);
});

test('a document that stores a view twice is not written by being read', () => {
  const { alice } = movedByBoth();
  const { spaceDoc } = alice.model.store.doc;
  let writes = 0;
  spaceDoc.on('update', () => writes++);
  alice.source.viewDataUpdate('one', () => ({ name: 'one' }));
  alice.source.viewDataGet('one');
  alice.source.viewManager.setCurrentView('one');
  expect(alice.source.viewManager.currentView$.value?.id).toBe('one');
  expect(writes).toBe(0);
});

test('a view moved by one and deleted by the other is kept', () => {
  const { alice, bob, exchange } = twoPeople();
  move(alice, 'one', 'end');
  bob.source.viewDataDelete('one');
  exchange();
  for (const person of [alice, bob]) {
    expect(storedIds(person)).toEqual(['two', 'one']);
    expect(ids(person)).toEqual(['two', 'one']);
  }
});

test('a view moved by one and edited by the other keeps the move', () => {
  const { alice, bob, exchange } = twoPeople();
  move(alice, 'one', 'end');
  freeze(bob);
  exchange();
  for (const person of [alice, bob]) {
    expect(storedIds(person)).toEqual(['two', 'one']);
    // The known limit of a move: Yjs has none, the view is stored anew.
    expect(one(person).frozenThrough).toBeUndefined();
  }
});

test('the stored shape is the one a whole write gave', () => {
  const { alice } = twoPeople();
  const before = alice.views();
  freeze(alice);
  resize(alice);
  const stored = alice.model.yBlock.get('prop:views') as YArray<YMap<unknown>>;
  expect(stored).toBeInstanceOf(YArray);
  const view = stored.get(0);
  expect(view).toBeInstanceOf(YMap);
  expect(view.get('columns')).toBeInstanceOf(YArray);
  expect((view.get('columns') as YArray<unknown>).get(1)).toBeInstanceOf(YMap);
  expect(stored.toJSON()).toEqual([
    {
      ...before[0],
      frozenThrough: 'status',
      columns: [
        { id: 'title', width: 200 },
        { id: 'status', width: 300 },
      ],
    },
    before[1],
  ]);
});
