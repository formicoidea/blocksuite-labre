import { getSelectedModelsCommand } from '@labre/affine-shared/commands';
import { TelemetryProvider } from '@labre/affine-shared/services';
import { isInsideBlockByFlavour } from '@labre/affine-shared/utils';
import type { SlashMenuConfig } from '@labre/affine-widget-slash-menu';
import { TableIcon } from '@blocksuite/icons/lit';

import { insertTableBlockCommand } from '../commands';
import {
  TABLE_SLASH_CAPTION,
  TABLE_SLASH_DESCRIPTION,
  TABLE_SLASH_NAME,
} from '../translations';
import { tableTooltip } from './tooltips';

export const tableSlashMenuConfig: SlashMenuConfig = {
  disableWhen: ({ model }) => model.flavour === 'affine:table',
  items: [
    {
      name: 'Table',
      nameWording: TABLE_SLASH_NAME,
      description: 'Create a simple table.',
      descriptionWording: TABLE_SLASH_DESCRIPTION,
      icon: TableIcon(),
      tooltip: {
        figure: tableTooltip,
        caption: 'Table',
        captionWording: TABLE_SLASH_CAPTION,
      },
      group: '4_Content & Media@0',
      when: ({ model }) =>
        !isInsideBlockByFlavour(model.store, model, 'affine:edgeless-text'),
      action: ({ std }) => {
        std.command
          .chain()
          .pipe(getSelectedModelsCommand)
          .pipe(insertTableBlockCommand, {
            place: 'after',
            removeEmptyLine: true,
          })
          .pipe(({ insertedTableBlockId }) => {
            if (insertedTableBlockId) {
              const telemetry = std.getOptional(TelemetryProvider);
              telemetry?.track('BlockCreated', {
                blockType: 'affine:table',
              });
            }
          })
          .run();
      },
    },
  ],
};
