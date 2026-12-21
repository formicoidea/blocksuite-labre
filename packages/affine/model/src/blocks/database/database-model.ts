import type { Text } from '@labre/store';
import {
  BaseBlockTransformer,
  BlockModel,
  BlockSchemaExtension,
  defineBlockSchema,
} from '@labre/store';

import { copyMiniApp } from '../embed/html/mini-app.js';
import type {
  ColumnDataType,
  SerializedCells,
  ViewBasicDataType,
} from './types.js';

export type DatabaseBlockProps = {
  views: ViewBasicDataType[];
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

export class DatabaseBlockModel extends BlockModel<DatabaseBlockProps> {}

// A snapshot creates a database. Keep the host's opaque JSON out of the
// store's Text/Boxed marker decoder, just like a standalone mini app.
class DatabaseTransformer extends BaseBlockTransformer<DatabaseBlockProps> {
  protected override _propsFromSnapshot(json: Record<string, unknown>) {
    if (!Array.isArray(json.views)) return super._propsFromSnapshot(json);
    const imports = new Map<number, unknown>();
    const views = json.views.map((view, index) => {
      if (view?.mode !== 'mini-app' || view.miniApp === undefined) return view;
      const { miniApp, ...rest } = view;
      imports.set(index, copyMiniApp(miniApp));
      return rest;
    });
    const props = super._propsFromSnapshot({ ...json, views });
    for (const [index, miniApp] of imports) {
      Object.assign(props.views[index], { miniApp });
    }
    return props;
  }
}

export const DatabaseBlockSchema = defineBlockSchema({
  flavour: 'affine:database',
  props: (internal): DatabaseBlockProps => ({
    views: [],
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
