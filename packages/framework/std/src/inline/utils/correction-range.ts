import { INLINE_ROOT_ATTR } from '../consts.js';

const inlineRootOf = (node: Node) =>
  (node instanceof Element ? node : node.parentElement)?.closest(
    `[${INLINE_ROOT_ATTR}]`
  );

/**
 * The words a spelling correction replaces, when they are in one text. Firefox
 * announces the correction BEFORE it selects them
 * (EditorBase::ReplaceTextAsAction): the selection may still be elsewhere, over
 * several blocks, and says nothing of what to replace.
 */
export function getCorrectionRange(event: InputEvent): Range | null {
  if (event.inputType !== 'insertReplacementText') return null;
  const [target] = event.getTargetRanges();
  if (!target) return null;
  const root = inlineRootOf(target.startContainer);
  if (!root || root !== inlineRootOf(target.endContainer)) return null;
  const range = document.createRange();
  range.setStart(target.startContainer, target.startOffset);
  range.setEnd(target.endContainer, target.endOffset);
  return range;
}
