/**
 * The drag preview builds without the editor-setting seam (#895).
 *
 * `PreviewHelper.getPreviewStd` read `EditorSettingProvider` with `std.get`,
 * so a host that registers no `EditorSettingExtension` got
 * `Service [AffineEditorSettingProvider] not found` on every block drag. The
 * seams table (docs/integrate/04-host-seams.md) promises the defaults of
 * `GeneralSettingSchema` instead; this is the test that mounts the preview
 * without the provider. `preview-release.unit.spec.ts` stubs the provider,
 * which is why it never caught this.
 *
 * The std is a real DI container holding only what the library registers
 * itself (the doc mode, the view-extension manager), as a host without the
 * seam would leave it.
 */
import { ViewExtensionManagerIdentifier } from '@labre/affine-ext-loader';
import {
  NoteBlockSchemaExtension,
  ParagraphBlockSchemaExtension,
  RootBlockSchemaExtension,
} from '@labre/affine-model';
import {
  DocModeProvider,
  EditorSettingProvider,
  GeneralSettingSchema,
} from '@labre/affine-shared/services';
import { Container } from '@labre/global/di';
import type { Store } from '@labre/store';
import { Text } from '@labre/store';
import {
  createAutoIncrementIdGenerator,
  TestWorkspace,
} from '@labre/store/test';
import { describe, expect, test } from 'vitest';

import type { AffineDragHandleWidget } from '../drag-handle.js';
import { PreviewHelper } from '../helpers/preview-helper.js';

function openStore() {
  const workspace = new TestWorkspace({
    id: 'drag-preview-no-setting-seam',
    idGenerator: createAutoIncrementIdGenerator(),
  });
  workspace.storeExtensions = [
    RootBlockSchemaExtension,
    NoteBlockSchemaExtension,
    ParagraphBlockSchemaExtension,
  ];
  workspace.meta.initialize();
  const store = workspace.createDoc('doc').getStore();
  let paragraphId = '';
  store.load(() => {
    const page = store.addBlock('affine:page', {});
    const note = store.addBlock('affine:note', {}, page);
    paragraphId = store.addBlock(
      'affine:paragraph',
      { text: new Text('dragged') },
      note
    );
  });
  return { workspace, store, paragraphId };
}

function widgetWithoutSettingSeam(store: Store) {
  const container = new Container();
  container.addValue(DocModeProvider, {
    getEditorMode: () => 'page',
  } as never);
  container.addValue(ViewExtensionManagerIdentifier, {
    get: () => [],
  } as never);
  const provider = container.provider();
  return {
    std: {
      get: (id: never) => provider.get(id),
      getOptional: (id: never) => provider.getOptional(id),
    },
    store,
    host: { querySelector: () => null },
  } as unknown as AffineDragHandleWidget;
}

describe('the drag preview without EditorSettingExtension (#895)', () => {
  test('builds, with the schema defaults and its own override', () => {
    const { workspace, store, paragraphId } = openStore();
    try {
      const helper = new PreviewHelper(widgetWithoutSettingSeam(store));
      const { previewStd } = helper.getPreviewStd([paragraphId]);

      expect(previewStd.get(EditorSettingProvider).setting$.peek()).toEqual({
        ...GeneralSettingSchema.parse({}),
        edgelessDisableScheduleUpdate: true,
      });
      helper.releasePreviews();
    } finally {
      workspace.dispose();
    }
  });
});
