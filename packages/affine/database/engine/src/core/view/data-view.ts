import type { UniComponent } from '@labre/affine-shared/types';

import type { SingleView } from '../view-manager/single-view.js';
import type { ViewManager } from '../view-manager/view-manager.js';
import type { DataViewUILogicBaseConstructor } from './data-view-base.js';
import type { DataViewInstance, DataViewProps } from './types.js';

export type BasicViewDataType<
  Type extends string = string,
  T = NonNullable<unknown>,
> = {
  id: string;
  name: string;
  mode: Type;
} & T;

export type DefaultViewDataType = BasicViewDataType & {
  mode: string;
};

export type DataViewDataType = DefaultViewDataType;

export type DataViewMode = string;

export interface DataViewModelConfig<
  Data extends DataViewDataType = DataViewDataType,
> {
  /**
   * The English name a new view of this preset is given, and the fallback of
   * {@link defaultNameKey}. A seed: never translated in place, the creation
   * site writes the resolved name (`viewDefaultName`).
   */
  defaultName: string;
  /** The `com.labre.*` key of {@link defaultName}; absent, it is shown as is. */
  defaultNameKey?: string;
  dataViewManager: new (viewManager: ViewManager, viewId: string) => SingleView;
  defaultData: (viewManager: ViewManager) => Omit<Data, 'id' | 'name' | 'mode'>;
}

export type DataViewModel<
  Type extends string = DataViewMode,
  Data extends DataViewDataType = DataViewDataType,
> = {
  type: Type;
  model: DataViewModelConfig<Data>;
};

export type GetDataFromDataViewModel<Model> =
  Model extends DataViewModel<infer _, infer R> ? R : never;

type DataViewComponent = UniComponent<
  {
    props: DataViewProps;
  },
  DataViewInstance
>;

export interface DataViewRendererConfig {
  mobileView?: DataViewComponent;
  icon: UniComponent;
  /**
   * The icon of one view of this preset, when its stored data calls for another
   * than {@link icon} (a chart's type). Read in a render, so the signals it
   * reads redraw the tab. Return the same component for the same drawing, or
   * the icon remounts on every redraw; `undefined` falls back to `icon`.
   */
  viewIcon?: (data: DataViewDataType) => UniComponent | undefined;
  pcLogic: (view: SingleView) => DataViewUILogicBaseConstructor;
  mobileLogic?: (view: SingleView) => DataViewUILogicBaseConstructor;
}

/** A view's icon: its preset's drawing for it, else the preset's own icon. */
export const viewIconOf = (
  meta: Pick<ViewMeta, 'renderer'> | undefined,
  data: DataViewDataType | undefined
): UniComponent | undefined =>
  (data && meta?.renderer.viewIcon?.(data)) ?? meta?.renderer.icon;

export type ViewMeta<
  Type extends string = DataViewMode,
  Data extends DataViewDataType = DataViewDataType,
> = DataViewModel<Type, Data> & {
  renderer: DataViewRendererConfig;
};

export const viewType = <Type extends string>(type: Type) => ({
  type,
  createModel: <Data extends DataViewDataType>(
    model: DataViewModelConfig<Data>
  ): DataViewModel<Type, Data> & {
    createMeta: (renderer: DataViewRendererConfig) => ViewMeta<Type, Data>;
  } => ({
    type,
    model,
    createMeta: renderer => ({
      type,
      model,
      renderer,
    }),
  }),
});
