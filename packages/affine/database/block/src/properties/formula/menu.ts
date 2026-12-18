import {
  createPopup,
  menu,
  type MenuConfig,
  menuAnchorOf,
  type MenuButton,
  type PopupTarget,
  popupTargetFromElement,
  WINDOW_PADDING,
} from '@labre/affine-components/context-menu';
import type { Property, Wording } from '@labre/affine-database-engine';
import { TeXIcon } from '@blocksuite/icons/lit';
import { autoPlacement, offset, shift, size } from '@floating-ui/dom';

import { DATABASE_FORMULA_EDIT } from '../../translations.js';
import { FormulaEditor } from './editor.js';

const GAP = 4;

/** The editor's height when the window leaves room for it. */
export const EDITOR_MAX_HEIGHT = 440;
/** Below this the editor covers its anchor rather than shrink further. */
export const EDITOR_MIN_HEIGHT = 320;

/**
 * The editor's height for the room on its side: fixed by the anchor and the
 * window, never by its content, so a search or an error never moves it.
 */
export const editorHeight = (room: number) =>
  Math.floor(Math.min(EDITOR_MAX_HEIGHT, Math.max(EDITOR_MIN_HEIGHT, room)));

/**
 * Where the editor opened from a menu entry hangs: where the menu hung (the
 * column header, the properties list row), since the entry leaves with the
 * menu; the entry itself when the menu was opened some other way.
 */
export function editorAnchor(element: HTMLElement): PopupTarget {
  const opener = (element as Partial<MenuButton>).menu;
  return (opener && menuAnchorOf(opener)) ?? popupTargetFromElement(element);
}

/**
 * The formula editor under `target` (above it when there is more room
 * there), inside the window; returns its close. The popup closes on Escape,
 * a click outside, Cancel or Save; only Save writes. The anchor stays
 * marked active while the editor is open.
 */
export function openFormulaEditor(
  target: PopupTarget,
  property: Property,
  wording: Wording
): () => void {
  const editor = new FormulaEditor();
  editor.property = property;
  editor.wording = wording;
  const popupEnd = target.popupStart();
  const close = createPopup(target, editor, {
    onClose: popupEnd,
    middleware: [
      offset(GAP),
      autoPlacement({ allowedPlacements: ['bottom-start', 'top-start'] }),
      size({
        padding: WINDOW_PADDING,
        apply({ availableHeight, elements }) {
          elements.floating.style.height = `${editorHeight(availableHeight)}px`;
        },
      }),
      shift({ padding: WINDOW_PADDING, crossAxis: true }),
    ],
  });
  editor.onClose = close;
  return close;
}

/**
 * The settings of a `formula` column, drawn by the property menu through
 * `PropertyConfig.menu` (shown only while its data can be written): one
 * entry that opens the editor where the menu hung.
 */
export const formulaSettings = ({
  property,
  wording,
}: {
  property: Property;
  wording: Wording;
}): MenuConfig[] => [
  menu.action({
    name: wording(DATABASE_FORMULA_EDIT),
    prefix: TeXIcon(),
    testId: 'dv-formula-edit',
    select: element => {
      openFormulaEditor(editorAnchor(element), property, wording);
    },
  }),
];
