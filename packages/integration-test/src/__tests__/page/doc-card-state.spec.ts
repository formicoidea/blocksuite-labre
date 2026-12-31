import { REFERENCE_NODE } from '@labre/affine/shared/consts';
import { Text } from '@labre/store';
import { describe, expect, test } from 'vitest';

import { deepQueryAll } from '../utils/deep-query.js';
import { addChildPage, CHILD, settle } from '../utils/doc-cards.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

/**
 * A card, an embed or a mention says in words why its page cannot be read: the
 * host moved it to its trash, or the workspace does not have it (ADR 0071).
 *
 * What it would have caught: one sentence for both, so that a page the user can
 * restore reads as gone; a state only a colour or a strike-through carries; a
 * card that stays as it was until the document is opened again.
 */

const GONE = 'doc:gone';
const STATES: [string, string][] = [
  [CHILD, 'In trash'],
  [GONE, 'Unavailable'],
];

const trash = async (trashed: boolean) => {
  window.collection.meta.setDocMeta(CHILD, { trash: trashed });
  await settle(300);
};

/** The state chips drawn inside a block. */
const chips = (blockId: string) =>
  deepQueryAll(
    window.editor.host!.querySelector(`[data-block-id="${blockId}"]`)!,
    `.affine-embed-linked-doc-content-title-state,
     .affine-embed-synced-doc-card-content-title-state,
     .affine-reference-state,
     .citation-state`
  )
    .filter(chip => chip.checkVisibility())
    .map(chip => chip.textContent?.trim());

describe('in a page', () => {
  const CARDS: [string, string, object][] = [
    ['a list card', 'affine:embed-linked-doc', { style: 'list' }],
    ['a horizontal card', 'affine:embed-linked-doc', { style: 'horizontal' }],
    [
      'a citation',
      'affine:embed-linked-doc',
      { style: 'citation', footnoteIdentifier: '1' },
    ],
    ['an embed', 'affine:embed-synced-doc', {}],
  ];

  test.for(CARDS)('%s says its state', async ([, flavour, props]) => {
    const cleanup = await setupEditor('page');
    try {
      addChildPage();
      const { doc } = window;
      const note = doc.addBlock('affine:note', {}, doc.root!.id);
      const ids = STATES.map(([pageId]) =>
        doc.addBlock(flavour as never, { ...props, pageId }, note)
      );
      await settle(300);
      expect(chips(ids[0]), 'a page one can read').toEqual([]);

      await trash(true);
      expect(ids.map(chips)).toEqual(STATES.map(([, label]) => [label]));

      await trash(false);
      expect(chips(ids[0]), 'restored').toEqual([]);
    } finally {
      cleanup();
    }
  });

  test('a mention says its state, struck through only when missing', async () => {
    const cleanup = await setupEditor('page');
    try {
      addChildPage();
      const { doc } = window;
      const note = doc.addBlock('affine:note', {}, doc.root!.id);
      const ids = STATES.map(([pageId]) =>
        doc.addBlock(
          'affine:paragraph',
          {
            text: new Text([
              {
                insert: REFERENCE_NODE,
                attributes: { reference: { type: 'LinkedPage', pageId } },
              },
            ] as never),
          },
          note
        )
      );
      await settle(300);
      expect(chips(ids[0]), 'a page one can read').toEqual([]);

      await trash(true);
      expect(ids.map(chips)).toEqual(STATES.map(([, label]) => [label]));
      const struck = ids.map(
        id =>
          getComputedStyle(
            window.editor.host!.querySelector(
              `[data-block-id="${id}"] .affine-reference`
            )!
          ).textDecorationLine
      );
      expect(struck).toEqual(['none', 'line-through']);

      await trash(false);
      expect(chips(ids[0]), 'restored').toEqual([]);
    } finally {
      cleanup();
    }
  });
});

test.for([
  ['affine:embed-linked-doc', 'vertical', '[0,0,364,390]'],
  ['affine:embed-synced-doc', 'syncedDoc', '[0,0,370,455]'],
])('on the canvas, %s says its state', async ([flavour, style, xywh]) => {
  const cleanup = await setupEditor('edgeless');
  try {
    addChildPage();
    const { doc } = window;
    const { gfx } = getDocRootBlock(doc, window.editor, 'edgeless');
    const ids = STATES.map(([pageId], index) =>
      doc.addBlock(
        flavour as never,
        { pageId, style, xywh: xywh.replace('0', String(index * 400)) },
        gfx.surface!.id
      )
    );
    gfx.fitToScreen();
    await settle(300);
    expect(chips(ids[0]), 'a page one can read').toEqual([]);

    await trash(true);
    expect(ids.map(chips)).toEqual(STATES.map(([, label]) => [label]));
    // The embed's card used to keep its default size, wider than a small frame.
    const [chip] = window.editor.host!.querySelectorAll(
      '[class$="content-title-state"]'
    );
    const frame = chip.closest(`[data-block-id="${ids[0]}"]`)!;
    expect(chip.getBoundingClientRect().right).toBeLessThan(
      frame.getBoundingClientRect().right
    );
  } finally {
    cleanup();
  }
});
