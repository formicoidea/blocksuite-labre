import { EmbedLinkedDocModel, EmbedSyncedDocModel } from '@labre/affine-model';
import type { BlockModel } from '@labre/store';

import { matchModels } from './model/checker.js';

/** The other cards marked as the original of the page `model` is one of. */
function otherOriginals(model: BlockModel) {
  if (!matchModels(model, [EmbedLinkedDocModel, EmbedSyncedDocModel]))
    return [];
  const { origin, pageId } = model.props;
  if (origin !== true) return [];
  return model.store
    .getModelsByFlavour(['affine:embed-linked-doc', 'affine:embed-synced-doc'])
    .filter(
      other =>
        other !== model &&
        matchModels(other, [EmbedLinkedDocModel, EmbedSyncedDocModel]) &&
        other.props.origin === true &&
        other.props.pageId === pageId
    );
}

/**
 * Settles the `origin` of a doc card that was just copied, pasted or imported
 * (ADR 0071). From another document, or from one nobody can name
 * (`sourceDocId` undefined), it is a plain link: losing the mark keeps a page,
 * gaining it could send one to the trash. From its own document, it never adds
 * a second `true` for its page: beside its original the copy becomes a link,
 * while a cut card, whose original is gone, keeps its mark. Any other block is
 * left alone. Call it once the copy's model exists.
 */
export function settleCopiedOrigin(
  model: BlockModel,
  sourceDocId: string | undefined
): void {
  if (!matchModels(model, [EmbedLinkedDocModel, EmbedSyncedDocModel])) return;
  if (sourceDocId !== model.store.id || otherOriginals(model).length > 0) {
    model.store.updateBlock(model, { origin: false });
  }
}

/**
 * The reverse, for an original that a refused deletion brings back: it keeps
 * its mark, and a copy pasted meanwhile, which had taken it over, becomes a
 * plain link. Outside the history: no gesture of the user did it.
 */
export function settleRestoredOrigin(model: BlockModel): void {
  const { store } = model;
  store.withoutTransact(() =>
    otherOriginals(model).forEach(other =>
      store.updateBlock(other, { origin: false })
    )
  );
}
