/**
 * Host inline specs reach the default inline manager.
 *
 * Before this seam the default manager resolved a closed list of 14 spec
 * identifiers: a host spec registered with `InlineSpecExtension` was never
 * looked up, so the schema every paragraph, list, callout, table and
 * database cell normalises with stripped the host's attribute, and the
 * renderer never chose it. `HostInlineSpecExtension` registers under its own
 * identifier, which the default manager appends after its built-ins.
 *
 * Also the "mounts without the provider" check every seam carries: with no
 * host spec the manager holds exactly the built-in list, in its order.
 */
import { ViewExtensionManager } from '@labre/affine-ext-loader';
import { DefaultInlineManagerExtension } from '@labre/affine-inline-preset';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { Container } from '@labre/global/di';
import type { ExtensionType } from '@labre/store';
import { StdIdentifier } from '@labre/std';
import { HostInlineSpecExtension } from '@labre/std/inline';
import { html } from 'lit';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import { getInternalViewExtensions } from '../extensions/view.js';

const BUILT_IN_ORDER = [
  'bold',
  'italic',
  'underline',
  'overline',
  'strike',
  'inline-code',
  'background',
  'color',
  'latex',
  'reference',
  'link',
  'footnote',
  'mention',
  'comment',
];

const HostMentionSpec = HostInlineSpecExtension<AffineTextAttributes>(
  'host-test-mention',
  () => ({
    name: 'host-test-mention',
    schema: z.object({
      'host-test-mention': z
        .object({ id: z.string() })
        .optional()
        .nullable()
        .catch(undefined),
    }),
    match: delta => !!delta.attributes?.['host-test-mention'],
    renderer: ({ delta }) =>
      html`<span data-host-test-mention>${delta.insert}</span>`,
    embed: true,
  })
);

function defaultManager(...extra: ExtensionType[]) {
  const manager = new ViewExtensionManager(getInternalViewExtensions({}));
  const container = new Container();
  manager.get('page').forEach(ext => ext.setup(container));
  extra.forEach(ext => ext.setup(container));
  container.addImpl(StdIdentifier, () => ({}) as never);
  return container.provider().get(DefaultInlineManagerExtension.identifier);
}

describe('host inline specs', () => {
  test('without a host spec, the manager holds the built-ins in their order', () => {
    expect(defaultManager().specs.map(spec => spec.name)).toEqual(
      BUILT_IN_ORDER
    );
  });

  test('a host spec is appended after the built-ins, whose order is unchanged', () => {
    expect(
      defaultManager(HostMentionSpec).specs.map(spec => spec.name)
    ).toEqual([...BUILT_IN_ORDER, 'host-test-mention']);
  });

  test('its attribute survives the schema a paragraph normalises with', () => {
    const attributes = { bold: true, 'host-test-mention': { id: 'p1' } };
    const withHost = defaultManager(HostMentionSpec).getSchema();
    expect(withHost.parse(attributes)).toEqual(attributes);

    // The degraded path: unregistered, the attribute is stripped and the
    // inserted text renders as plain text.
    const without = defaultManager().getSchema();
    expect(without.parse(attributes)).toEqual({ bold: true });
  });

  test('its renderer is chosen, and it counts as an embed', () => {
    const manager = defaultManager(HostMentionSpec);
    const delta = {
      insert: 'Owner',
      attributes: { 'host-test-mention': { id: 'p1' } },
    } as const;
    expect(manager.embedChecker(delta)).toBe(true);

    const result = manager.getRenderer()({
      delta,
      selected: false,
      startOffset: 0,
      endOffset: delta.insert.length,
      lineIndex: 0,
      editor: {} as never,
    });
    expect(result.strings.join('')).toContain('data-host-test-mention');
  });
});
