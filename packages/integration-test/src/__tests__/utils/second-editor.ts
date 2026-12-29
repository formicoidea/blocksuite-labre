import type { DocMode } from '@labre/affine/model';
import { DocModeExtension } from '@labre/affine/shared/services';
import type { ExtensionType, Store } from '@labre/store';
import { Subscription } from 'rxjs';

import { TestAffineEditorContainer } from '../../index.js';

const PANEL_WIDTH = 480;

/**
 * A second editor on the page, as a host's side panel beside the one
 * `setupEditor` mounted: fixed on the right edge, `width` wide, on top of it.
 * The caller unmounts it; `store` is the caller's too.
 */
export async function mountSecondEditor(
  store: Store,
  mode: DocMode,
  { width = PANEL_WIDTH, extensions = [] as ExtensionType[] } = {}
) {
  const panel = document.createElement('div');
  panel.dataset.testid = 'side-panel';
  Object.assign(panel.style, {
    position: 'fixed',
    top: '0',
    right: '0',
    width: `${width}px`,
    height: '100vh',
    overflow: 'auto',
    zIndex: '10',
    background: 'white',
  });
  const editor = new TestAffineEditorContainer();
  editor.doc = store;
  editor.mode = mode;
  // The first editor's extensions, with a mode of its own: the first one's
  // `DocModeProvider` answers for the first editor.
  const own = [
    DocModeExtension({
      getEditorMode: () => editor.mode,
      setEditorMode: newMode => editor.switchEditor(newMode),
      getPrimaryMode: () => editor.mode,
      setPrimaryMode: () => {},
      togglePrimaryMode: () => editor.mode,
      onPrimaryModeChange: () => new Subscription(),
    }),
    ...extensions,
  ];
  editor.pageSpecs = [...window.editor.pageSpecs, ...own];
  editor.edgelessSpecs = [...window.editor.edgelessSpecs, ...own];
  panel.append(editor);
  document.body.append(panel);
  await editor.updateComplete;
  return { editor, unmount: () => panel.remove() };
}
