import {
  makeTemplateSnapshot,
  type SurfaceElementsJSON,
  surfaceText,
  type Template,
} from '@labre/affine-gfx-template';
import { translateKey } from '@labre/affine-shared/services';
import type { BlockStdScope } from '@labre/std';

import { edgyDynamicProps } from './dynamic-elements.js';

export { DYN_SCALE, dynToModel } from './dynamic-elements.js';

/**
 * The "EDGY dynamic" template — the relational metamodel drawn on the facets
 * background, and the ONE template of this pack that cannot be derived from
 * its command: `edgy.insertDynamic` INSERTS this very object
 * (`createEdgyDynamic`), so deriving it from itself would be circular.
 *
 * Its own module for exactly that reason: `actions.ts` needs the template,
 * `templates/index.ts` needs the command registry to derive the rest of the
 * palette, and a single templates module would close the loop
 * templates → commands → actions → templates.
 */

/**
 * The board as snapshot elements: {@link edgyDynamicProps} with every word
 * resolved through the host's catalogue when `std` is a real inserting editor,
 * the English fallback when building the module's own `content` (no editor
 * exists yet at that point) — and stored as a serialized `Y.Text`, where
 * `addElement` takes the plain string the headless builder returns.
 */
function dynamic(std?: BlockStdScope): SurfaceElementsJSON {
  const props = edgyDynamicProps(
    std ? (key, fallback) => translateKey(std, key, fallback) : undefined
  );
  return Object.fromEntries(
    Object.entries(props).map(([id, element]) => [
      id,
      typeof element['text'] === 'string'
        ? { ...element, text: surfaceText(element['text']) }
        : element,
    ])
  );
}

const NAME = 'EDGY dynamic';

/** Exported for direct insertion from the EDGY senior toolbar menu. */
export const edgyDynamicTemplate: Template = {
  name: NAME,
  type: 'template',
  // The thumbnail follows the board: the circles are drawn where the cropped
  // {@link CROP} box puts them once it is fitted into the 135 × 80 tile
  // (height-bound, `s = 80 / CROP.h`), so the tile shows the same framing the
  // template actually inserts rather than a Venn floating in a tile of its own.
  preview: `<svg width="100%" height="100%" viewBox="0 0 135 80" xmlns="http://www.w3.org/2000/svg"><circle cx="53.6" cy="28" r="27.2" fill="#00ea4e" opacity="0.9"/><circle cx="81.4" cy="28" r="27.2" fill="#034cee" opacity="0.9"/><circle cx="67.5" cy="52" r="27.2" fill="#ff0056" opacity="0.9"/><path d="M53.6 28 H81.4 M55.1 30.6 L66 49.4 M79.9 30.6 L69 49.4" stroke="#fff" stroke-width="3"/><rect x="48.6" y="23" width="10" height="10" fill="#fff"/><circle cx="81.4" cy="28" r="5" fill="#fff"/><path d="M63 48 h7 l4 4 -4 4 h-7 z" fill="#fff"/></svg>`,
  // Stamped by hand, and it is the one `commandId` in this pack that is a
  // literal rather than a derivation: importing the registry here would close
  // the very loop this module exists to avoid. The coverage test pairs the two
  // and fails the day the command is renamed.
  commandId: 'edgy.insertDynamic',
  content: makeTemplateSnapshot(dynamic(), NAME),
  localize: std => makeTemplateSnapshot(dynamic(std), NAME),
};
