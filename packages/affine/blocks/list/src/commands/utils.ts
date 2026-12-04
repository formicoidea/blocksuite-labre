import type { ListBlockModel } from '@labre/affine-model';
import { correctNumberedListsOrderToPrev } from '@labre/affine-shared/utils';
import type { Store } from '@labre/store';

// Moved to the shared utils for the note block's indent / dedent (#765); the
// list package keeps exporting it for its callers and for hosts.
export { correctNumberedListsOrderToPrev };

export function correctListOrder(doc: Store, model: ListBlockModel) {
  // old numbered list has no order
  if (model.props.type === 'numbered' && !Number.isInteger(model.props.order)) {
    correctNumberedListsOrderToPrev(doc, model, false);
  }
  // if list is not numbered, order should be null
  if (model.props.type !== 'numbered') {
    model.props.order = null;
  }
}
