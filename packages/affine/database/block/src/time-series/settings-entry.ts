import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import type { ViewSettingsMenuContext } from '@labre/affine-database-engine';
import { ArrowRightSmallIcon, HistoryIcon } from '@blocksuite/icons/lit';
import { html } from 'lit';

import { HostedDataSourceBase } from '../external-data-source.js';
import { seriesChromeOf } from './mount.js';
import { popSeriesSettings } from './settings-panel.js';
import {
  DATABASE_SERIES_SETTINGS,
  DATABASE_SERIES_SETTINGS_OFF,
  DATABASE_SERIES_SETTINGS_ON,
  DATABASE_SERIES_SETTINGS_PAUSED,
} from './translations.js';

/**
 * « Track over time » in a view's settings, after « Source »: drawn only
 * under the host seam, for a viewer the host lets configure the source, on
 * a view that takes settings. The state is read once, when the menu opens.
 */
export function seriesSettingsItems({
  std,
  dataViewLogic,
  target,
  reopen,
  wording,
}: ViewSettingsMenuContext): MenuConfig[] | undefined {
  const view = dataViewLogic.view;
  const dataSource = view.manager.dataSource;
  if (!(dataSource instanceof HostedDataSourceBase)) return;
  if (view.readonly$.value || view.shownAsFallback$.value) return;
  const chrome = seriesChromeOf(
    std,
    dataSource,
    dataSource.hostModel.id,
    view.id
  );
  const series = chrome?.host.state(chrome.ref).peek();
  if (!chrome || !series?.rights.configure) return;
  let status = DATABASE_SERIES_SETTINGS_OFF;
  if (series.enabled) status = DATABASE_SERIES_SETTINGS_ON;
  else if (series.management?.configured) {
    status = DATABASE_SERIES_SETTINGS_PAUSED;
  }
  return [
    menu.action({
      name: wording(DATABASE_SERIES_SETTINGS),
      prefix: HistoryIcon(),
      postfix: html`<div style="font-size: 14px;">
          ${wording(status)}
        </div>
        ${ArrowRightSmallIcon()}`,
      testId: 'dv-view-setting-series',
      select: () => {
        popSeriesSettings(target, chrome, series, undefined, reopen);
      },
    }),
  ];
}
