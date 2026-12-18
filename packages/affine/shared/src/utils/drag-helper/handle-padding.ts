import { ListBlockModel, ParagraphBlockModel } from '@labre/affine-model';
import type { BlockComponent } from '@labre/std';

import { calculateCollapsedSiblings } from '../collapsed/paragraph.js';
import { matchModels } from '../model/checker.js';

const HANDLE_GAP = 2;
const TOGGLE_WIDTH = 16;

/** A passage shares one gutter. Reserve the toggle for the entire group. */
export function getDragHandleLeftPadding(blocks: readonly BlockComponent[]) {
  const hasToggle = blocks.some(
    ({ model }) =>
      (matchModels(model, [ListBlockModel]) && model.children.length > 0) ||
      (matchModels(model, [ParagraphBlockModel]) &&
        model.props.type.startsWith('h') &&
        calculateCollapsedSiblings(model).length > 0)
  );
  return hasToggle ? HANDLE_GAP + TOGGLE_WIDTH : HANDLE_GAP;
}
