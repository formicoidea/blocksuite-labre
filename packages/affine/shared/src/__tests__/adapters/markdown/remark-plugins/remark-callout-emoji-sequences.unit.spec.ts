/**
 * The callout marker accepts a whole emoji sequence, not one code point.
 *
 * Would have caught #809: `/^\[!([\p{Extended_Pictographic}]?)\]/u` matched a
 * single code point, so `> [!⚠️]` (U+26A0 U+FE0F), the syntax the callout
 * export writes and the workspace connector documents, imported as a plain
 * quote whose first line read `[!⚠️]`. About 700 of the 1 870 emojis of the
 * picker failed: variation selectors, ZWJ sequences, skin tones, flags,
 * keycaps, tag sequences.
 *
 * GitHub alerts (`[!WARNING]`) stay out of scope, a bare digit is not a
 * keycap, and the marker holds ONE emoji: two pictographs with no ZWJ
 * between them (`[!💡💡]`) stay a quote, as they did before #809.
 */
import type { Root } from 'mdast';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';

import { remarkGfm } from '../../../../adapters/markdown/gfm';
import { remarkCallout } from '../../../../adapters/markdown/remark-plugins/remark-callout';

const process = (content: string) => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkCallout);
  return processor.runSync(processor.parse(content)) as Root;
};

describe('callout marker with a multi-code-point emoji (#809)', () => {
  it.each([
    ['💡 single code point', '💡'],
    ['⚠️ U+26A0 U+FE0F', '⚠️'],
    ['❤️ U+2764 U+FE0F', '❤️'],
    ['👩‍💻 ZWJ sequence', '👩‍💻'],
    ['👍🏽 skin tone', '👍🏽'],
    ['🇫🇷 flag', '🇫🇷'],
    ['1️⃣ keycap', '1️⃣'],
    ['🏴󠁧󠁢󠁥󠁮󠁧󠁿 tag sequence', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'],
    ['❤️‍🔥 FE0F then ZWJ', '❤️‍🔥'],
    ['🧑🏽‍💻 skin tone then ZWJ', '🧑🏽‍💻'],
    ['⚠ bare, no FE0F', '⚠'],
    ['empty marker', ''],
  ])('%s is a callout', (_, emoji) => {
    const root = process(`> [!${emoji}]\n>\n> Body`);
    expect(root.children[0].data).toEqual({
      isCallout: true,
      calloutEmoji: emoji,
    });
  });

  it.each(['[!WARNING]', '[!1]', '[!a💡]', '[!💡💡]', '[!🇫]'])(
    '%s stays a quote',
    marker => {
      expect(process(`> ${marker}\n> Body`).children[0].data).toBeUndefined();
    }
  );
});
