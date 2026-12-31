import { settleRestoredOrigin } from '@labre/affine-shared/utils';
import { StoreExtension } from '@labre/store';

/** Keeps one original card per page when the host refuses a deletion (ADR 0071). */
export class RestoredOriginExtension extends StoreExtension {
  static override readonly key = 'labre-restored-origin';

  override loaded() {
    // The history completes the subject when the store is disposed.
    this.store.history.onTakenBack.subscribe(ids =>
      ids.forEach(id => {
        const model = this.store.getBlock(id)?.model;
        if (model) settleRestoredOrigin(model);
      })
    );
  }
}
