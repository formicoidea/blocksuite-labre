import {
  CenterPeekIcon,
  ExpandFullIcon,
  OpenInNewIcon,
  RightSidebarIcon,
  SplitViewIcon,
} from '@blocksuite/icons/lit';
import { createIdentifier } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';
import { type ExtensionType } from '@labre/store';
import type { TemplateResult } from 'lit';

import { isNewTabTrigger, isNewViewTrigger } from '../utils/event.js';
import {
  type ChromeWording,
  OPEN_DOC_CENTER_PEEK,
  OPEN_DOC_FULL_PAGE,
  OPEN_DOC_NEW_TAB,
  OPEN_DOC_NEW_VIEW,
  OPEN_DOC_SIDE_PEEK,
  TOOLBAR_OPEN_THIS_DOC,
  translateKey,
} from './translation-service/index.js';

export type OpenDocMode =
  | 'open-in-active-view'
  | 'open-in-new-view'
  | 'open-in-new-tab'
  | 'open-in-center-peek'
  | 'open-in-side-peek';

export interface OpenDocConfigItem {
  type: OpenDocMode;
  /** Absent: the library's icon for the mode. */
  icon?: TemplateResult<1>;
  /** The entry's words, a key and its English. Absent: the library's. */
  label?: ChromeWording;
}
export interface OpenDocConfig {
  items: OpenDocConfigItem[];
}

export interface OpenDocService {
  isAllowed: (mode: OpenDocMode) => boolean;
  items: (OpenDocConfigItem & { icon: TemplateResult<1> })[];
  /**
   * The host named the modes it opens (`OpenDocExtension`). Absent, `items`
   * only answers `isAllowed` and no menu lists it: a host that declared
   * nothing must not grow entries it may not handle.
   */
  declared?: boolean;
}

export const OpenDocExtensionIdentifier = createIdentifier<OpenDocService>(
  'AffineOpenDocExtension'
);

const MODES: Record<
  OpenDocMode,
  { icon: () => TemplateResult<1>; label: ChromeWording }
> = {
  'open-in-side-peek': { icon: RightSidebarIcon, label: OPEN_DOC_SIDE_PEEK },
  'open-in-active-view': { icon: ExpandFullIcon, label: OPEN_DOC_FULL_PAGE },
  'open-in-new-tab': { icon: OpenInNewIcon, label: OPEN_DOC_NEW_TAB },
  'open-in-center-peek': { icon: CenterPeekIcon, label: OPEN_DOC_CENTER_PEEK },
  'open-in-new-view': { icon: SplitViewIcon, label: OPEN_DOC_NEW_VIEW },
};

const openDocExtension = (
  config: OpenDocConfig,
  declared: boolean
): ExtensionType => ({
  setup: di => {
    di.override(OpenDocExtensionIdentifier, () => {
      const allowedOpenDocModes = new Set(config.items.map(item => item.type));
      return {
        isAllowed: (mode: OpenDocMode) => allowedOpenDocModes.has(mode),
        items: config.items.map(item => ({
          ...item,
          icon: item.icon ?? MODES[item.type].icon(),
        })),
        declared,
      };
    });
  },
});

/** Host seam: the ways this host opens a page, in the order menus list them. */
export const OpenDocExtension = (config: OpenDocConfig): ExtensionType =>
  openDocExtension(config, true);

export const DefaultOpenDocExtension = openDocExtension(
  {
    items: [
      { type: 'open-in-active-view', label: TOOLBAR_OPEN_THIS_DOC },
      { type: 'open-in-center-peek' },
    ],
  },
  false
);

/** A page something points at, and how that thing asks the host to open it. */
export interface OpenDocTarget {
  pageId: string;
  open: (openMode: OpenDocMode, event?: MouseEvent) => void;
}

/** One entry of an « open » menu. */
export interface OpenDocAction {
  mode: OpenDocMode;
  label: string;
  icon: TemplateResult<1>;
  disabled: boolean;
  run: () => void;
}

/**
 * The entries every « open » menu lists for a target: the modes the host
 * declared, in its order. The one place that turns them into entries.
 *
 * A page that targets itself is already open in full: that entry is disabled.
 *
 * `keepOpenThisPage` is for the toolbars that offered « Open this page » before
 * hosts could declare modes: undeclared, they keep that entry alone.
 */
export function openDocActions(
  std: BlockStdScope,
  target: OpenDocTarget,
  { keepOpenThisPage = false }: { keepOpenThisPage?: boolean } = {}
): OpenDocAction[] {
  const service = std.getOptional(OpenDocExtensionIdentifier);
  if (!service) return [];
  const items = service.declared
    ? service.items
    : service.items.filter(
        ({ type }) => keepOpenThisPage && type === 'open-in-active-view'
      );

  return items.map(({ type: mode, icon, label }) => ({
    mode,
    label: translateKey(std, ...(label ?? MODES[mode].label)),
    icon,
    disabled: mode === 'open-in-active-view' && target.pageId === std.store.id,
    run: () => target.open(mode),
  }));
}

/**
 * The mode a click asks for by itself: Ctrl/Cmd or the middle button a new
 * tab, Ctrl/Cmd+Alt a new view. `undefined`: the host's default.
 */
export function openDocModeOf(event?: MouseEvent): OpenDocMode | undefined {
  if (isNewTabTrigger(event)) return 'open-in-new-tab';
  if (isNewViewTrigger(event)) return 'open-in-new-view';
  return undefined;
}

/**
 * Whether `bindOpenDocGestures` decides this click, so that the element's own
 * handler leaves it alone: it names a mode, and the host declared its modes.
 * Undeclared, the element answers every click as it always did.
 */
export function asksOpenDocMode(
  std: BlockStdScope,
  event?: MouseEvent
): boolean {
  return (
    !!std.getOptional(OpenDocExtensionIdentifier)?.declared &&
    !!openDocModeOf(event)
  );
}
