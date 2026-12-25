import {
  type DatabaseBlockModel,
  decodeMiniAppContent,
  miniAppTitle,
  parseMiniAppImport,
  type ViewBasicDataType,
} from '@labre/affine-model';
import {
  createMiniAppSession,
  type MiniAppConfig,
  type MiniAppViewContext,
  MINI_APP_NAME,
} from '@labre/affine-shared/services';
import { createIdentifier } from '@labre/global/di';
import { computed } from '@preact/signals-core';

import { viewType } from '../../core/view/data-view.js';
import {
  FlatSingleView,
  type FlatViewDataType,
  flatViewDefaultData,
} from '../flat/flat-view-manager.js';

export const miniAppViewType = viewType('mini-app');

export type MiniAppViewData = FlatViewDataType<typeof miniAppViewType.type> &
  Pick<ViewBasicDataType, 'sourceId' | 'databaseId' | 'miniAppRef'>;

// Per database, never a global reference to the current editor.
export const MiniAppViewHostKey = createIdentifier<{
  model: DatabaseBlockModel;
  config: MiniAppConfig | undefined;
}>('mini-app-view-host');

export class MiniAppSingleView extends FlatSingleView<MiniAppViewData> {
  override get type() {
    return this.data$.value?.mode ?? miniAppViewType.type;
  }

  get host() {
    return this.serviceGet(MiniAppViewHostKey);
  }

  // Subscribe to the entry separately. Replacing views or writing another
  // key must not parse this HTML again or restart a running session.
  private readonly content$ = computed(() => {
    const ref = this.data$.value?.miniAppRef;
    return ref && this.host?.model.miniAppContent(ref.contentId);
  });
  private readonly importId$ = computed(
    () => this.data$.value?.miniAppRef?.importId
  );
  readonly miniApp$ = computed(() => {
    const id = this.importId$.value;
    if (id) return decodeMiniAppContent(this.content$.value, id);
    return;
  });

  // Even when an older peer replaces all views, only a different import
  // or source should discard a running frame or a pick.
  private readonly binding$ = computed(() => {
    const data = this.data$.value;
    const host = this.host;
    if (!host?.config || data?.mode !== miniAppViewType.type) return;
    const view: MiniAppViewContext = {
      blockId: host.model.id,
      viewId: this.id,
      databaseId: data.databaseId ?? host.model.props.externalSourceId$?.value,
      sourceId: data.sourceId,
    };
    return JSON.stringify({ view, ref: data.miniAppRef });
  });

  readonly binding = computed(() => {
    const value = this.binding$.value;
    const host = this.host;
    if (!value || !host?.config) return;
    const { view }: { view: MiniAppViewContext } = JSON.parse(value);
    const parsed = parseMiniAppImport(this.miniApp$.value);
    const docId = host.model.store.id;
    return {
      view,
      docId,
      session: parsed
        ? createMiniAppSession(host.config, {
            docId,
            blockId: view.blockId,
            view,
            miniApp: parsed,
          })
        : undefined,
    };
  });

  override nameSet(name: string) {
    if (
      this.readonly$.peek() ||
      this.data$.peek()?.mode !== miniAppViewType.type ||
      name === this.name$.peek()
    )
      return;
    this.host?.model.store.captureSync();
    super.nameSet(name);
  }

  async pick(signal: AbortSignal, defaultName: string = MINI_APP_NAME[1]) {
    const host = this.host;
    const current = this.binding.peek();
    if (!current || !host?.config?.pick || this.readonly$.peek()) return;
    const { model } = host;
    const picked = await host.config.pick({
      docId: current.docId,
      view: { ...current.view },
    });
    if (
      signal.aborted ||
      picked == null ||
      model.store.disposed ||
      model.store.readonly ||
      this.readonly$.peek() ||
      this.manager.currentViewId$.peek() !== this.id ||
      this.binding.peek() !== current
    )
      return;
    const miniApp = parseMiniAppImport(picked);
    if (!miniApp) throw new Error('Invalid mini app import');
    model.store.captureSync();
    model.store.transact(() => {
      const previous = this.data$.peek()?.miniAppRef;
      // Check after the dialog closes so a concurrent rename wins. The
      // previous title is already in the import, not a second stored field.
      const automaticName = miniAppTitle(this.miniApp$.peek()) ?? defaultName;
      const miniAppRef = model.storeMiniApp(miniApp);
      this.dataUpdate(({ name }) => ({
        miniAppRef,
        ...(name === automaticName
          ? { name: miniAppTitle(miniApp) ?? defaultName }
          : {}),
      }));
      model.releaseMiniApp(previous);
    });
  }
}

export const miniAppViewModel = miniAppViewType.createModel<MiniAppViewData>({
  defaultName: MINI_APP_NAME[1],
  defaultNameKey: MINI_APP_NAME[0],
  dataViewManager: MiniAppSingleView,
  defaultData: flatViewDefaultData,
});
