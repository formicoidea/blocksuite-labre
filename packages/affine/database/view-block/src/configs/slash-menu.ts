import {
  FeatureFlagService,
  BLOCK_TYPE_TODO_LIST,
} from '@labre/affine-shared/services';
import { isInsideBlockByFlavour } from '@labre/affine-shared/utils';
import { type SlashMenuConfig } from '@labre/affine-widget-slash-menu';
import { viewDefaultName } from '@labre/affine-database-engine';
import { DatabaseTableViewIcon } from '@blocksuite/icons/lit';

import type { DataViewBlockComponent } from '../data-view-block';
import { ToDoListTooltip } from './tooltips';
import { DATABASE_SLASH_TODO } from '@labre/affine-database-block/translations';

export const dataViewSlashMenuConfig: SlashMenuConfig = {
  disableWhen: ({ model }) => {
    return model.flavour === 'affine:data-view';
  },
  items: [
    {
      name: DATABASE_SLASH_TODO[1],
      nameWording: DATABASE_SLASH_TODO,
      searchAlias: ['todo view'],
      icon: DatabaseTableViewIcon(),
      tooltip: {
        figure: ToDoListTooltip(([, english]) => english),
        figureWording: ToDoListTooltip,
        caption: BLOCK_TYPE_TODO_LIST[1],
        captionWording: BLOCK_TYPE_TODO_LIST,
      },
      group: '7_Database@1',
      when: ({ model, std }) =>
        !isInsideBlockByFlavour(model.store, model, 'affine:edgeless-text') &&
        !!std.get(FeatureFlagService).getFlag('enable_block_query'),

      action: ({ model, std }) => {
        const { host } = std;
        const parent = host.store.getParent(model);
        if (!parent) return;
        const index = parent.children.indexOf(model);
        const id = host.store.addBlock(
          'affine:data-view',
          {},
          host.store.getParent(model),
          index + 1
        );
        const dataViewModel = host.store.getBlock(id)!;

        const dataView = std.view.getBlock(
          dataViewModel.id
        ) as DataViewBlockComponent | null;
        const dataSource = dataView?.dataSource;
        dataSource?.viewManager.viewAdd(
          'table',
          viewDefaultName(dataSource.viewMetaGet('table'), std)
        );

        if (model.text?.length === 0) {
          model.store.deleteBlock(model);
        }
      },
    },
  ],
};
