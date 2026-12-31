import { getSurfaceBlock } from '@labre/affine-block-surface';
import {
  type DocMode,
  ListBlockModel,
  NoteBlockModel,
  NoteDisplayMode,
  ParagraphBlockModel,
} from '@labre/affine-model';
import { LINKED_DOC_NOTE_STYLE } from '@labre/affine-shared/consts';
import {
  CHROME_NOTHING_CHANGED,
  CHROME_UNTITLED,
  NotificationProvider,
  TOAST_LINKED_DOC_CREATED,
  TOOLBAR_CREATE_LINKED_DOC,
  translateKey,
} from '@labre/affine-shared/services';
import { matchModels } from '@labre/affine-shared/utils';
import type { BlockStdScope } from '@labre/std';
import {
  type BlockModel,
  type BlockSnapshot,
  type DraftModel,
  Slice,
  type Store,
  Text,
} from '@labre/store';

import {
  EMBED_CANCEL,
  EMBED_CONFIRM,
  EMBED_DOC_CREATED_UNDO_MESSAGE,
  EMBED_PROMPT_TITLE_MESSAGE,
} from '../translations';

// Throttle delay for block updates to reduce unnecessary re-renders
// - Prevents rapid-fire updates when multiple blocks are updated in quick succession
// - Ensures UI remains responsive while maintaining performance
// - Small enough to feel instant to users, large enough to batch updates effectively
export const RENDER_CARD_THROTTLE_MS = 60;

function filterTextModel(model: BlockModel) {
  if (matchModels(model, [ParagraphBlockModel, ListBlockModel])) {
    return !!model.text?.toString().length;
  }
  return false;
}

export function getNotesFromDoc(doc: Store) {
  const notes = doc.root?.children.filter(
    child =>
      matchModels(child, [NoteBlockModel]) &&
      child.props.displayMode !== NoteDisplayMode.EdgelessOnly
  );

  if (!notes || !notes.length) {
    return null;
  }

  return notes;
}

export function isEmptyDoc(doc: Store | null, mode: DocMode) {
  if (!doc) {
    return true;
  }

  if (mode === 'page') {
    const notes = getNotesFromDoc(doc);
    if (!notes || !notes.length) {
      return true;
    }
    return notes.every(note => isEmptyNote(note));
  } else {
    const surface = getSurfaceBlock(doc);
    if (surface?.elementModels.length || doc.blockSize > 2) {
      return false;
    }
    return true;
  }
}

export function isEmptyNote(note: BlockModel) {
  return note.children.every(block => {
    return (
      block.flavour === 'affine:paragraph' &&
      (!block.text || block.text.length === 0)
    );
  });
}

/**
 * Gets the document content with a max length.
 */
export function getDocContentWithMaxLength(doc: Store, maxlength = 500) {
  const notes = getNotesFromDoc(doc);
  if (!notes) return;

  const noteChildren = notes.flatMap(note =>
    note.children.filter(model => filterTextModel(model))
  );
  if (!noteChildren.length) return;

  let count = 0;
  let reached = false;
  const texts = [];

  for (const model of noteChildren) {
    let t = model.text?.toString();
    if (t?.length) {
      const c: number = count + Math.max(0, texts.length - 1);

      if (t.length + c > maxlength) {
        t = t.substring(0, maxlength - c);
        reached = true;
      }

      texts.push(t);
      count += t.length;

      if (reached) {
        break;
      }
    }
  }

  return texts.join('\n');
}

export function getTitleFromSelectedModels(selectedModels: DraftModel[]) {
  const firstBlock = selectedModels[0];
  const isParagraph = (
    model: DraftModel
  ): model is DraftModel<ParagraphBlockModel> =>
    model.flavour === 'affine:paragraph';
  if (isParagraph(firstBlock) && firstBlock.props.type.startsWith('h')) {
    return firstBlock.props.text.toString();
  }
  return undefined;
}

/**
 * Whether `doc` can no longer hold the link, now that the title is given. Says
 * so on a locked page; a closed one has nobody to tell.
 */
function stoppedMeanwhile(std: BlockStdScope, doc: Store) {
  if (doc.disposed) return true;
  if (!doc.readonly) return false;
  std
    .getOptional(NotificationProvider)
    ?.toast(translateKey(std, ...CHROME_NOTHING_CHANGED));
  return true;
}

/**
 * The title of a page about to be created and linked here. `null` is « do not
 * create it »: the person cancelled, or this document can no longer hold the
 * link. The document is checked before the prompt and again after, since the
 * prompt stays open as long as the person wants: every creator goes through
 * here, and a page created for a refused link would stay in the workspace with
 * nothing linking it (#906).
 */
export async function promptDocTitle(std: BlockStdScope, autofill?: string) {
  const { store } = std;
  if (store.readonly) return null;
  const notification = std.getOptional(NotificationProvider);
  if (!notification) return undefined;

  const title = await notification.prompt({
    title: translateKey(std, ...TOOLBAR_CREATE_LINKED_DOC),
    message: translateKey(std, ...EMBED_PROMPT_TITLE_MESSAGE),
    placeholder: translateKey(std, ...CHROME_UNTITLED),
    autofill,
    confirmText: translateKey(std, ...EMBED_CONFIRM),
    cancelText: translateKey(std, ...EMBED_CANCEL),
  });
  if (title === null || stoppedMeanwhile(std, store)) return null;
  return title;
}

export function notifyDocCreated(std: BlockStdScope) {
  std.getOptional(NotificationProvider)?.notifyWithUndoAction({
    title: translateKey(std, ...TOAST_LINKED_DOC_CREATED),
    message: translateKey(std, ...EMBED_DOC_CREATED_UNDO_MESSAGE),
    accent: 'info',
    duration: 10 * 1000,
  });
}

/**
 * Moves the selected blocks to a new page and leaves its card in their place.
 * Answers the page, or nothing when none was created: the caller announces the
 * page only when there is one.
 */
export async function convertSelectedBlocksToLinkedDoc(
  std: BlockStdScope,
  doc: Store,
  selectedModels: DraftModel[] | Promise<DraftModel[]>,
  docTitle?: string
) {
  const models = await selectedModels;
  // The draft is async: the document may be closed (ADR 0057) or read-only by
  // now, and the page is created before its card is written.
  if (stoppedMeanwhile(std, doc)) return;
  const slice = std.clipboard.sliceToSnapshot(Slice.fromModels(doc, models));
  if (!slice) {
    return;
  }
  const firstBlock = models[0];
  if (!firstBlock) {
    return;
  }
  // if title undefined, use the first heading block content as doc title
  const title = docTitle || getTitleFromSelectedModels(models);
  const linkedDoc = createLinkedDocFromSlice(std, doc, slice.content, title);
  // insert linked doc card
  doc.addSiblingBlocks(
    doc.getBlock(firstBlock.id)!.model,
    [
      {
        flavour: 'affine:embed-linked-doc',
        pageId: linkedDoc.id,
        style: LINKED_DOC_NOTE_STYLE,
        origin: true,
      },
    ],
    'before'
  );
  // delete selected elements
  models.forEach(model => doc.deleteBlock(model.id));
  return linkedDoc;
}

/**
 * One after the other: a block with children takes longer to come in, and the
 * ones that follow would pass it.
 */
async function pasteInOrder(
  std: BlockStdScope,
  snapshots: BlockSnapshot[],
  doc: Store,
  parent: string
) {
  for (const snapshot of snapshots) {
    await std.clipboard
      .pasteBlockSnapshot(snapshot, doc, parent)
      .catch(console.error);
  }
}

export function createLinkedDocFromSlice(
  std: BlockStdScope,
  doc: Store,
  snapshots: BlockSnapshot[],
  docTitle?: string
) {
  const _doc = doc.workspace.createDoc();
  const linkedDoc = _doc.getStore();
  linkedDoc.load(() => {
    const rootId = linkedDoc.addBlock('affine:page', {
      title: new Text(docTitle),
    });
    linkedDoc.addBlock('affine:surface', {}, rootId);
    const noteId = linkedDoc.addBlock('affine:note', {}, rootId);
    void pasteInOrder(std, snapshots, linkedDoc, noteId);
  });
  return linkedDoc;
}
