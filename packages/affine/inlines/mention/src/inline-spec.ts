import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { StdIdentifier } from '@labre/std';
import { InlineSpecExtension } from '@labre/std/inline';
import { html } from 'lit';
import { z } from 'zod';

/**
 * The stored `mention` attribute. `date` and `dateMode` (ADR 0061) are
 * optional and each falls back to absent on its own, so a malformed date
 * never takes the mention down with it. `dateMode` reads any string: a mode
 * a newer client appended survives a rewrite here and reads as no mode
 * (`readDateMode`). The schema strips what it does not name, so a key left
 * out here is dropped by every write through the inline editor.
 */
export const mentionAttributeSchema = z.object({
  mention: z
    .object({
      member: z.string(),
      notification: z.string().optional(),
      date: z.number().optional().catch(undefined),
      dateMode: z.string().optional().catch(undefined),
    })
    .optional()
    .nullable()
    .catch(undefined),
});

export const MentionInlineSpecExtension =
  InlineSpecExtension<AffineTextAttributes>('mention', provider => {
    const std = provider.get(StdIdentifier);
    return {
      name: 'mention',
      schema: mentionAttributeSchema,
      match: delta => {
        return !!delta.attributes?.mention?.member;
      },
      renderer: ({ delta, selected, editor, startOffset }) => {
        return html`<affine-mention
          .delta=${delta}
          .std=${std}
          .selected=${selected}
          .editor=${editor}
          .startOffset=${startOffset}
        ></affine-mention>`;
      },
      embed: true,
    };
  });
