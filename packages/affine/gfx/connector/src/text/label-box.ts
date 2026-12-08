import {
  getFontString,
  getLineHeight,
  getTextWidth,
  wrapText,
} from '@labre/affine-gfx-text';
import type { ConnectorElementModel } from '@labre/affine-model';
import type { XYWH } from '@labre/global/gfx';

/** The label editor's padding, which its measured box includes. */
export const LABEL_HORIZONTAL_PADDING = 2;
export const LABEL_VERTICAL_PADDING = 2;

/**
 * The size of the box a centre label's text needs, measured the way the label
 * editor sizes it once typed: one line as wide as the text, wrapped at the
 * label's max width, plus the editor's padding.
 *
 * Why it exists: `hasLabel()` paints a label only when `labelXYWH` is set, and
 * every creator but the editor wrote `text` alone — the `.bpmn` importer and
 * five framework toolboxes. A BPMN flow named « Oui » was stored and never
 * shown (connector bench GF3, 08/12). The connector watcher seeds the box with
 * this size the first time a local gesture routes such a connector.
 */
export function measuredLabelSize(model: ConnectorElementModel): {
  w: number;
  h: number;
} {
  const text = model.text?.toString() ?? '';
  const { fontFamily, fontSize, fontStyle, fontWeight } = model.labelStyle;
  const font = getFontString({ fontFamily, fontSize, fontStyle, fontWeight });
  const { hasMaxWidth, maxWidth } = model.labelConstraints;
  const natural =
    Math.ceil(getTextWidth(text, font)) + LABEL_HORIZONTAL_PADDING * 2;
  const w = hasMaxWidth ? Math.min(natural, maxWidth) : natural;
  const lines = wrapText(text, font, w).split('\n').length;
  const lineHeight = getLineHeight(fontFamily, fontSize, fontWeight);
  return { w, h: Math.ceil(lines * lineHeight) + LABEL_VERTICAL_PADDING * 2 };
}

/**
 * The box the centre label paints in, or `null` when it paints none.
 *
 * Its stored box when it has one. A text stored WITHOUT a box (a headless
 * writer, such as the workspace connector, routes no path and so never meets
 * the watcher's seed; a document written before the seed) gets the measured
 * box centred at its offset distance, derived on every paint and never
 * written: opening a document writes nothing, a readonly viewer included.
 * The first local gesture that routes the connector records it.
 *
 * ponytail: until that gesture the label is painted only — `elementBound`,
 * `includesPoint`, the view's label hit target and the toolbar's text styles
 * still read the stored box, so it cannot be clicked or styled yet. Have them
 * read this box if a host reports it. It also measures the text on every
 * paint; cache by text and style if a board with hundreds shows in a profile.
 */
export function paintedCentreLabelXYWH(
  model: ConnectorElementModel
): XYWH | null {
  if (model.hasLabel()) return model.labelXYWH!;
  if (
    model.labelXYWH ||
    model.labelEditing ||
    !model.labelDisplay ||
    !model.text?.toString().trim() ||
    model.path.length < 2
  ) {
    return null;
  }
  const { w, h } = measuredLabelSize(model);
  const [cx, cy] = model.getPointByOffsetDistance(model.labelOffset.distance);
  return [cx - w / 2, cy - h / 2, w, h];
}
