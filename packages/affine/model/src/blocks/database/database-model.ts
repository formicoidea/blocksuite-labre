import type { Text } from '@labre/store';
import {
  BaseBlockTransformer,
  BlockModel,
  BlockSchemaExtension,
  defineBlockSchema,
} from '@labre/store';
import * as Y from 'yjs';

import type { MiniAppImport } from '../embed/html/mini-app.js';
import type {
  ColumnDataType,
  MiniAppRef,
  SerializedCells,
  ViewBasicDataType,
} from './types.js';

export type DatabaseBlockProps = {
  views: ViewBasicDataType[];
  /** One Y.Map entry per immutable JSON payload, never part of views. */
  miniAppContents?: Record<string, string>;
  title: Text;
  cells: SerializedCells;
  columns: Array<ColumnDataType>;
  comments?: Record<string, boolean>;
  // Optional id of a host-provided external data source. When set and a
  // DatabaseDataSourceProvider is registered, the block renders via the
  // injected source instead of the inline blob source. Default undefined =
  // identical to legacy behavior.
  externalSourceId?: string;
};

export function copyMiniAppRef(ref: MiniAppRef): MiniAppRef {
  return { ...ref, importId: crypto.randomUUID() };
}

export function decodeMiniAppContent(
  json: string | undefined,
  importId: string
): unknown {
  if (typeof json !== 'string' || typeof importId !== 'string' || !importId)
    return;
  try {
    const data: unknown = JSON.parse(json);
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return { ...data, importId };
    }
  } catch {
    // A corrupt or newer encoding is never a reason to rewrite the block.
  }
  return;
}

const protectedHistories = new WeakSet<Y.UndoManager>();

// Yjs undoes insertions in reverse order. References are written last, so
// the live Yjs views already reflect the undo when it reaches the payload.
// The store's signal snapshots are only updated after this transaction.
function protectSharedImports(history: Y.UndoManager) {
  if (protectedHistories.has(history)) return;
  protectedHistories.add(history);
  const canDelete = history.deleteFilter;
  history.deleteFilter = item => {
    if (!canDelete(item)) return false;
    const parent = item.parent;
    if (!(parent instanceof Y.Map)) return true;
    if (
      item.parentSub === 'prop:miniAppContents' &&
      parent.get('sys:flavour') === 'affine:database'
    ) {
      // Deleting the map recursively deletes even another peer's entries.
      const contents = parent.get('prop:miniAppContents');
      if (contents instanceof Y.Map && contents.size > 0) return false;
      const views = parent.get('prop:views');
      return (
        !(views instanceof Y.Array) ||
        !views
          .toArray()
          .some(
            view => view instanceof Y.Map && view.get('mode') === 'mini-app'
          )
      );
    }
    const block = parent.parent;
    if (
      !(block instanceof Y.Map) ||
      block.get('prop:miniAppContents') !== parent ||
      block.get('sys:flavour') !== 'affine:database'
    )
      return true;
    const views = block.get('prop:views');
    return (
      !(views instanceof Y.Array) ||
      !views.toArray().some(view => {
        const ref = view instanceof Y.Map && view.get('miniAppRef');
        return ref instanceof Y.Map && ref.get('contentId') === item.parentSub;
      })
    );
  };
}

export class DatabaseBlockModel extends BlockModel<DatabaseBlockProps> {
  constructor() {
    super();
    this.created.subscribe(() =>
      protectSharedImports(this.store.history.undoManager)
    );
  }

  miniAppContent(contentId: string) {
    const contents = this.props.miniAppContents$?.value;
    if (
      typeof contentId !== 'string' ||
      !contents ||
      !Object.hasOwn(contents, contentId)
    )
      return;
    return contents[contentId];
  }

  /** Called in the same transaction as the view write. Never replace a live map. */
  addMiniAppContent(json: string, importId: string): MiniAppRef {
    const contentId = crypto.randomUUID();
    const contents = this.props.miniAppContents;
    if (contents) contents[contentId] = json;
    else this.props.miniAppContents = { [contentId]: json };
    return { contentId, importId };
  }

  storeMiniApp({ importId, ...content }: MiniAppImport): MiniAppRef {
    return this.addMiniAppContent(JSON.stringify(content), importId);
  }

  /** Only the displaced key can be collected. Peers may still be sending
   * references for other entries. Dormant layouts also own a reference. */
  releaseMiniApp(ref: MiniAppRef | undefined) {
    const contents = this.props.miniAppContents;
    if (!ref || !contents || !Object.hasOwn(contents, ref.contentId)) return;
    if (
      !this.props.views.some(
        view => view.miniAppRef?.contentId === ref.contentId
      )
    ) {
      delete contents[ref.contentId];
    }
  }
}

// Pasted blocks have their own map. Its immutable strings stay opaque even
// when an import contains the store's internal Text or Boxed markers.
class DatabaseTransformer extends BaseBlockTransformer<DatabaseBlockProps> {
  protected override _propsFromSnapshot(json: Record<string, unknown>) {
    const props = super._propsFromSnapshot(json);
    if (Array.isArray(props.views)) {
      props.views = props.views.map(view =>
        view?.miniAppRef
          ? { ...view, miniAppRef: copyMiniAppRef(view.miniAppRef) }
          : view
      );
    }
    return props;
  }
}

export const DatabaseBlockSchema = defineBlockSchema({
  flavour: 'affine:database',
  props: (internal): DatabaseBlockProps => ({
    views: [],
    miniAppContents: undefined,
    title: internal.Text(),
    cells: Object.create(null),
    columns: [],
    comments: undefined,
    externalSourceId: undefined,
  }),
  metadata: {
    role: 'hub',
    version: 4,
    parent: ['affine:note'],
    children: ['affine:paragraph', 'affine:list'],
  },
  transformer: configs => new DatabaseTransformer(configs),
  toModel: () => new DatabaseBlockModel(),
});

export const DatabaseBlockSchemaExtension =
  BlockSchemaExtension(DatabaseBlockSchema);
