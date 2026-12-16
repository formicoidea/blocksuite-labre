import {
  createPopup,
  menu,
  type MenuConfig,
  type PopupTarget,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import type { Property, Wording } from '@labre/affine-database-engine';
import { TeXIcon } from '@blocksuite/icons/lit';
import { flip, offset, shift } from '@floating-ui/dom';

import { DATABASE_FORMULA_EDIT } from '../../translations.js';
import { FormulaEditor } from './editor.js';

const GAP = 4;
const MARGIN = 8;

/**
 * The formula editor over `target`; returns its close. The popup closes on
 * Escape, a click outside, Cancel or Save; only Save writes.
 */
export function openFormulaEditor(
  target: PopupTarget,
  property: Property,
  wording: Wording
): () => void {
  const editor = new FormulaEditor();
  editor.property = property;
  editor.wording = wording;
  const close = createPopup(target, editor, {
    middleware: [offset(GAP), flip(), shift({ padding: MARGIN })],
  });
  editor.onClose = close;
  return close;
}

/**
 * The settings of a `formula` column, drawn by the property menu through
 * `PropertyConfig.menu` (shown only while its data can be written): one
 * entry that opens the editor where the menu stood.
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
      openFormulaEditor(popupTargetFromElement(element), property, wording);
    },
  }),
];
