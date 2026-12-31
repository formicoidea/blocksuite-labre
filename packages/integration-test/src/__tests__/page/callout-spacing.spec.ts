import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { addNote } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * The callout's margin was written under `:host`, which matches nothing in a
 * block (no shadow root): callouts in a row were drawn as one torn box. Only a
 * real layout shows it, hence a browser test.
 */
describe('callouts in a row', () => {
  beforeEach(() => setupEditor('page'));

  test('are 8px apart', async () => {
    const doc = window.doc;
    const noteId = addNote(doc);
    for (const line of ['un', 'deux', 'trois']) {
      const calloutId = doc.addBlock('affine:callout', {}, noteId);
      doc.addBlock('affine:paragraph', { text: new Text(line) }, calloutId);
    }
    await wait(200);

    const boxes = Array.from(
      document.querySelectorAll('.affine-callout-block-container'),
      box => box.getBoundingClientRect()
    );
    expect(boxes).toHaveLength(3);
    expect(boxes[1]!.top - boxes[0]!.bottom).toBeCloseTo(8, 0);
    expect(boxes[2]!.top - boxes[1]!.bottom).toBeCloseTo(8, 0);
  });
});
