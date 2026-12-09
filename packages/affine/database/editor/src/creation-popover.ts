import {
  connectDatabaseToSource,
  DATABASE_CREATION_TITLE,
  type DatabaseCreationMenu,
  type DatabaseCreationRequest,
  placeViewThroughHost,
  reconnectDatabaseView,
} from '@labre/affine-database-block';
import {
  menu,
  type MenuConfig,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import {
  type DataSourcePickerDatabase,
  DataSourcePickerProvider,
  type DataSourcePickerService,
  translateKey,
} from '@labre/affine-shared/services';
import { popupTargetReturningFocus } from '@labre/affine-database-engine';
import { LinkIcon } from '@blocksuite/icons/lit';
import type { BlockStdScope } from '@labre/std';

import { dataSourcePickerItems } from './data-source-picker.js';
import {
  named,
  namingStepOptions,
  newSourceEntry,
  sourceSearch,
} from './new-source-entry.js';
import {
  DATABASE_CREATION_LINK_EXISTING,
  DATABASE_CREATION_NEW_SOURCE,
  PICKER_NEW_SOURCE,
  PICKER_TITLE,
} from './translations.js';

type ConnectedModel = Parameters<typeof connectDatabaseToSource>[1];

/** The block the entry inserted, while it is still a database. */
function databaseModel(
  std: BlockStdScope,
  blockId: string
): ConnectedModel | null {
  const model = std.store.getModelById(blockId);
  return model?.flavour === 'affine:database'
    ? (model as ConnectedModel)
    : null;
}

/**
 * Connect the block to `sourceId` of `database`: `connectDatabaseToSource`
 * for a block with no source, `reconnectDatabaseView` on `viewId` (else the
 * first view) for a hosted block whose view cannot read its source (ADR
 * 0035 amendment of 2026-10-29). One undo step; `false` when nothing was
 * written.
 */
function connectBlock(
  std: BlockStdScope,
  blockId: string,
  viewId: string | undefined,
  database: Pick<DataSourcePickerDatabase, 'id'>,
  sourceId: string
): boolean {
  const model = databaseModel(std, blockId);
  if (!model) return false;
  if (model.props.externalSourceId === undefined) {
    return connectDatabaseToSource(std, model, {
      database: database as DataSourcePickerDatabase,
      sourceId,
    });
  }
  const view = viewId ?? model.props.views[0]?.id;
  return view
    ? reconnectDatabaseView(std, model, { database, sourceId, viewId: view })
    : false;
}

/**
 * An existing source goes through the host's `placeView` (issue #701),
 * gesture `'connect'`, with the view it re-points; one the host just
 * created for this gesture does not.
 */
function connectExisting(
  std: BlockStdScope,
  picker: DataSourcePickerService,
  blockId: string,
  viewId: string | undefined,
  database: DataSourcePickerDatabase,
  sourceId: string
) {
  const model = databaseModel(std, blockId);
  const reconnects = model?.props.externalSourceId !== undefined;
  const view = reconnects ? (viewId ?? model?.props.views[0]?.id) : undefined;
  placeViewThroughHost({
    picker,
    store: std.store,
    ref: {
      gesture: 'connect',
      databaseId: database.id,
      sourceId,
      docId: std.store.id,
      blockId,
      ...(view === undefined ? {} : { viewId: view }),
    },
    placeNow: () => connectBlock(std, blockId, viewId, database, sourceId),
  });
}

/**
 * The existing sources, every pick connecting through `placeView`; those of
 * `databaseId` alone when given.
 */
function existingSourceItems(
  std: BlockStdScope,
  picker: DataSourcePickerService,
  blockId: string,
  viewId: string | undefined,
  databaseId?: string
): MenuConfig[] {
  return dataSourcePickerItems(std, picker, {
    ...(databaseId === undefined ? {} : { databaseId }),
    offerCreate: false,
    // `offerCreate: false`: every pick here is an existing source.
    onPick: ({ database, sourceId }) =>
      connectExisting(std, picker, blockId, viewId, database, sourceId),
  });
}

/**
 * The popover's items, from the picker alone (held by
 * `creation-popover.unit.spec.ts`): "New empty source" when the host creates
 * a database, "Link an existing source" when it lists one, each connecting
 * the block it was opened over (`connectBlock`). A cancelled creation
 * (`null`, or a database with no source) writes nothing.
 */
export function databaseCreationItems(
  std: BlockStdScope,
  picker: DataSourcePickerService,
  blockId: string,
  viewId?: string
): MenuConfig[] {
  const t = (wording: readonly [string, string]) =>
    translateKey(std, wording[0], wording[1]);
  const createDatabase = picker.createDatabase;
  const list = picker.list();
  const newSource =
    createDatabase &&
    newSourceEntry(std, picker.sourceName, {
      name: t(DATABASE_CREATION_NEW_SOURCE),
      testId: 'database-creation-new-source',
      create: sourceName => {
        createDatabase
          .call(picker, ...named(sourceName))
          .then(database => {
            const source = database?.sources[0];
            if (database && source) {
              connectBlock(std, blockId, viewId, database, source.id);
            }
          })
          .catch(console.error);
      },
    });
  return [
    (popover, index) =>
      newSource && !std.store.readonly ? newSource(popover, index) : undefined,
    menu.subMenu({
      name: t(DATABASE_CREATION_LINK_EXISTING),
      prefix: LinkIcon(),
      // The entry's test id names the entry, the options' the menu it opens.
      class: 'database-creation-link-existing',
      testId: 'database-creation-link-existing-entry',
      hide: () => list.value.length === 0,
      options: {
        testId: 'database-creation-link-existing',
        items: existingSourceItems(std, picker, blockId, viewId),
      },
    }),
  ];
}

/**
 * A new source in the BLOCK's database (`createSource`, never
 * `createDatabase`), then `viewId` re-pointed to it in one undo step, with
 * no `placeView`: the gesture created the source (issue #758). Nothing is
 * written when the host answers `null` or the page turned read-only.
 */
async function createSourceForView(
  std: BlockStdScope,
  picker: DataSourcePickerService,
  blockId: string,
  viewId: string | undefined,
  sourceName: string | undefined
) {
  const databaseId = databaseModel(std, blockId)?.props.externalSourceId;
  const createSource = picker.createSource;
  // Re-read here: the naming step may have stayed open while the page
  // turned read-only.
  if (databaseId === undefined || !createSource || std.store.readonly) return;
  // One creation at a time per view: a double click or a second Enter
  // while the host answers would leave an orphan source and two undo steps.
  const key = `${std.store.id}/${blockId}/${viewId ?? ''}`;
  if (creating.has(key)) return;
  creating.add(key);
  try {
    const source = await createSource.call(
      picker,
      databaseId,
      ...named(sourceName)
    );
    // And again after: the page may turn read-only while the host answers.
    if (!source || std.store.readonly) return;
    connectBlock(std, blockId, viewId, { id: databaseId }, source.id);
  } finally {
    creating.delete(key);
  }
}

/** The views whose `create` is waiting for the host (`createSourceForView`). */
const creating = new Set<string>();

/**
 * One part of the popover, for a host's action under a view whose source
 * cannot be read (issue #758, ADR 0035 amendment of 2026-12-09): `'pick'`
 * lists the host's existing sources (no creation), `'create'` opens the
 * naming step, or creates at once without the host's `sourceName`.
 */
function openOffer(
  std: BlockStdScope,
  picker: DataSourcePickerService,
  target: PopupTarget,
  request: DatabaseCreationRequest & { offer: 'pick' | 'create' }
) {
  const { blockId, viewId } = request;
  const t = (wording: readonly [string, string]) =>
    translateKey(std, wording[0], wording[1]);
  if (request.offer === 'pick') {
    // The block's own database, as a view's "Source" list: picking another
    // one without `crossDatabaseViews` would move the block, and its other
    // views with it (`reconnectDatabaseView`).
    const home = databaseModel(std, blockId)?.props.externalSourceId;
    const scope = picker.crossDatabaseViews === true ? undefined : home;
    popMenu(target, {
      options: {
        title: { text: t(PICKER_TITLE) },
        testId: 'database-unreadable-pick',
        ...(scope === undefined ? {} : { search: sourceSearch(std) }),
        items: existingSourceItems(std, picker, blockId, viewId, scope),
      },
    });
    return;
  }
  const create = async (sourceName: string | undefined) => {
    try {
      await createSourceForView(std, picker, blockId, viewId, sourceName);
    } catch (error) {
      console.error(error);
    }
  };
  if (!picker.sourceName) {
    void create(undefined);
    return;
  }
  popMenu(target, {
    options: {
      title: { text: t(PICKER_NEW_SOURCE) },
      ...namingStepOptions(std, picker.sourceName, {
        name: t(PICKER_NEW_SOURCE),
        testId: 'database-unreadable-create',
        create,
      }),
    },
  });
}

/**
 * The creation menu of the `core-database` bundle (ADR 0035 §5, amendment of
 * 2026-10-28): "Table View" and "Kanban View" insert a native database at
 * once and open this popover over it, so a host's database is created or
 * linked only when the reader says which. Escape or a click outside closes
 * it and leaves the native database, which renders and stays editable; a
 * host that sets `requireSource` gets it drawn as an empty view whose
 * "Connect a source" reopens this popover (ADR 0035 amendment of
 * 2026-10-29). Closing writes nothing either way. Without a host picker the
 * entries never call it. A request with `offer` opens one part of it under
 * an unreadable view (issue #758).
 */
export function databaseCreationMenu(): DatabaseCreationMenu {
  return {
    open: (request: DatabaseCreationRequest) => {
      const { std, blockId, anchor, viewId, offer, opener } = request;
      const picker = std.getOptional(DataSourcePickerProvider);
      if (!picker) return;
      const target = popupTargetReturningFocus(anchor, opener);
      if (offer) {
        openOffer(std, picker, target, { ...request, offer });
        return;
      }
      popMenu(target, {
        options: {
          title: { text: translateKey(std, ...DATABASE_CREATION_TITLE) },
          testId: 'database-creation-popover',
          items: databaseCreationItems(std, picker, blockId, viewId),
        },
      });
    },
  };
}
