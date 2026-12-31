import { isFrameBlock } from '@labre/affine-block-frame';
import { getSurfaceBlock, isNoteBlock } from '@labre/affine-block-surface';
import {
  copyMiniApp,
  EmbedHtmlModel,
  EmbedLinkedDocModel,
  EmbedSyncedDocModel,
  type FrameBlockModel,
  type NoteBlockModel,
  NoteDisplayMode,
} from '@labre/affine-model';
import { replaceIdMiddleware } from '@labre/affine-shared/adapters';
import {
  DocModeProvider,
  LinkedDocCreationProvider,
} from '@labre/affine-shared/services';
import {
  getBlockProps,
  matchModels,
  settleCopiedOrigin,
} from '@labre/affine-shared/utils';
import type { EditorHost } from '@labre/std';
import { GfxBlockElementModel, type GfxModel } from '@labre/std/gfx';
import {
  type BlockSnapshot,
  type Store,
  Text,
  type Transformer,
} from '@labre/store';

import {
  getElementProps,
  mapFrameIds,
  sortEdgelessElements,
} from '../../../edgeless/utils/clone-utils.js';

export function createLinkedDocFromNote(
  doc: Store,
  note: NoteBlockModel,
  docTitle?: string
) {
  const _doc = doc.workspace.createDoc();
  const transformer = doc.getTransformer([
    replaceIdMiddleware(doc.workspace.idGenerator),
  ]);
  const blockSnapshot = transformer.blockToSnapshot(note);
  if (!blockSnapshot) {
    console.error('Failed to create linked doc from note');
    return;
  }
  blockSnapshot.props.displayMode = NoteDisplayMode.DocAndEdgeless;
  const linkedDoc = _doc.getStore({ id: doc.id });
  linkedDoc.load(() => {
    const rootId = linkedDoc.addBlock('affine:page', {
      title: new Text(docTitle),
    });
    linkedDoc.addBlock('affine:surface', {}, rootId);
    transformer
      .snapshotToBlock(blockSnapshot, linkedDoc, rootId)
      .catch(console.error);
  });

  return linkedDoc;
}

/** One after the other: a note with many blocks takes longer to come in. */
async function addInOrder(
  transformer: Transformer,
  notes: BlockSnapshot[],
  doc: Store,
  parent: string
) {
  for (const note of notes) {
    await transformer.snapshotToBlock(note, doc, parent).catch(console.error);
  }
}

export function createLinkedDocFromEdgelessElements(
  host: EditorHost,
  elements: GfxModel[],
  docTitle?: string
) {
  // The host can override creation to persist/register the doc (see
  // LinkedDocCreationProvider); otherwise fall back to an in-workspace doc.
  const creation = host.std.getOptional(LinkedDocCreationProvider);
  const linkedDoc = creation
    ? creation.createLinkedDoc(host, docTitle)
    : host.store.workspace.createDoc().getStore();
  // The cards it takes are links in the new page (ADR 0071): those of a note
  // here, those of the canvas below.
  const transformer = host.store.getTransformer([
    ({ slots }) => {
      const subscription = slots.afterImport.subscribe(payload => {
        if (payload.type === 'block') {
          settleCopiedOrigin(payload.model, undefined);
        }
      });
      return () => subscription.unsubscribe();
    },
  ]);
  linkedDoc.load(() => {
    const rootId = linkedDoc.addBlock('affine:page', {
      title: new Text(docTitle),
    });
    const surfaceId = linkedDoc.addBlock('affine:surface', {}, rootId);
    const surface = getSurfaceBlock(linkedDoc);
    if (!surface) return;

    const sortedElements = sortEdgelessElements(elements);
    const ids = new Map<string, string>();
    const notes: BlockSnapshot[] = [];
    sortedElements.forEach(model => {
      let newId = model.id;
      if (model instanceof GfxBlockElementModel) {
        const blockProps = getBlockProps(model);
        if (isNoteBlock(model)) {
          const blockSnapshot = transformer.blockToSnapshot(model);
          if (blockSnapshot) notes.push(blockSnapshot);
        } else {
          // A direct canvas child bypasses the note snapshot transformer.
          if (
            model instanceof EmbedHtmlModel &&
            blockProps.miniApp !== undefined
          ) {
            blockProps.miniApp = copyMiniApp(blockProps.miniApp);
          }
          if (matchModels(model, [EmbedLinkedDocModel, EmbedSyncedDocModel])) {
            Object.assign(blockProps, { origin: false });
          }
          if (isFrameBlock(model)) {
            mapFrameIds(blockProps as FrameBlockModel['props'], ids);
          }

          newId = linkedDoc.addBlock(model.flavour, blockProps, surfaceId);
        }
      } else {
        const props = getElementProps(model, ids, sortedElements);
        newId = surface.addElement(props);
      }
      ids.set(model.id, newId);
    });
    void addInOrder(transformer, notes, linkedDoc, rootId);
  });

  host.std.get(DocModeProvider).setPrimaryMode('edgeless', linkedDoc.id);
  return linkedDoc;
}
