import type { Root } from 'mdast';
import type { Plugin } from 'unified';
import { visit } from 'unist-util-visit';

/**
 * The callout marker at the start of a quote's first line: `[!💡]`, or `[!]`
 * for a callout with no emoji (the `?` sits inside the group, which then
 * captures `''`).
 *
 * The emoji is a whole sequence, as a reader sees one, not one code point: a
 * variation selector (⚠️ is U+26A0 U+FE0F), a skin tone (👍🏽), a ZWJ sequence
 * (👩‍💻), a flag (🇫🇷), a keycap (1️⃣), a tag sequence (🏴󠁧󠁢󠁥󠁮󠁧󠁿). The export writes
 * `> [!${emoji}]` with whatever the picker stored, and a marker limited to one
 * code point read about 700 of the picker's emojis back as a quote (#809).
 *
 * `u`, not `v` with `\p{RGI_Emoji}`: the bundles target ES2022, TypeScript
 * rejects `v` below ES2024, and RGI_Emoji would refuse a bare ⚠ (no FE0F)
 * that this marker always accepted.
 *
 * ONE emoji, never a run of them: a flag is two regional indicators; a keycap
 * is `#`, `*` or a digit, an optional U+FE0F, then U+20E3; anything else is a
 * pictograph with an optional skin tone or U+FE0F and optional tag
 * characters, then any number of `U+200D pictograph (skin tone | U+FE0F)?`
 * links. So `[!💡💡]`, `[!1]` and `[!WARNING]` stay quotes. Code points that
 * render invisibly are written as escapes.
 */
const calloutRegex =
  // Matches "[!⚠️]", "[!👩‍💻]", "[!]"; rejects "[!WARNING]", "[!1]", "[!💡💡]".
  /^\[!((?:\p{Regional_Indicator}{2}|[#*0-9]\u{FE0F}?\u{20E3}|\p{Extended_Pictographic}[\p{Emoji_Modifier}\u{FE0F}]?[\u{E0020}-\u{E007F}]*(?:\u{200D}\p{Extended_Pictographic}[\p{Emoji_Modifier}\u{FE0F}]?)*)?)\]/u;

export const remarkCallout: Plugin<[], Root> = () => {
  return tree => {
    visit(tree, 'blockquote', node => {
      // Only process the first child of the blockquote
      const firstChild = node.children[0];
      let children = node.children;
      if (firstChild?.type === 'paragraph') {
        const firstNode = firstChild.children[0];
        if (firstNode?.type === 'text') {
          const text = firstNode.value;
          const match = text.match(calloutRegex);
          if (match) {
            const calloutEmoji = match[1];
            // Set the callout data
            node.data = {
              isCallout: true,
              calloutEmoji,
            };

            // Remove the matched callout pattern
            const currentText = text
              .replace(calloutRegex, '')
              .replace(/^\n/, '');

            // If only one child node and it's empty text, remove all children
            if (firstChild.children.length === 1 && currentText.length === 0) {
              firstChild.children = [];
              // If the first child only has one text node, and the text is only whitespace, remove the first child of blockquote
              children = children.slice(1);
            } else {
              // Otherwise keep remaining children with the callout pattern removed
              firstChild.children[0] = {
                type: 'text',
                value: currentText.trim(),
              };
            }
          }
        }
      }

      node.children = [...children];
    });
  };
};

/**
 * Extend the BlockquoteData interface to include isCallout and calloutEmoji properties
 */
declare module 'mdast' {
  interface BlockquoteData {
    isCallout?: boolean;
    calloutEmoji?: string;
  }
}
