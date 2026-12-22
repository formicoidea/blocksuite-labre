import type { Text } from '@labre/store';
import {
  BaseBlockTransformer,
  BlockModel,
  BlockSchemaExtension,
  defineBlockSchema,
} from '@labre/store';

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
  return { contentId: ref.contentId, importId: crypto.randomUUID() };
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

export class DatabaseBlockModel extends BlockModel<DatabaseBlockProps> {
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
