import {
  createIdentifier,
  type ServiceIdentifier,
  type ServiceProvider,
} from '@labre/global/di';
import type { BaseTextAttributes, ExtensionType } from '@labre/store';

import type { InlineSpecs } from './type.js';

export const InlineSpecIdentifier =
  createIdentifier<unknown>('AffineInlineSpec');

export function InlineSpecExtension<TextAttributes extends BaseTextAttributes>(
  name: string,
  getSpec: (provider: ServiceProvider) => InlineSpecs<TextAttributes>
): ExtensionType & {
  identifier: ServiceIdentifier<InlineSpecs<TextAttributes>>;
};
export function InlineSpecExtension<TextAttributes extends BaseTextAttributes>(
  spec: InlineSpecs<TextAttributes>
): ExtensionType & {
  identifier: ServiceIdentifier<InlineSpecs<TextAttributes>>;
};
export function InlineSpecExtension<TextAttributes extends BaseTextAttributes>(
  nameOrSpec: string | InlineSpecs<TextAttributes>,
  getSpec?: (provider: ServiceProvider) => InlineSpecs<TextAttributes>
): ExtensionType & {
  identifier: ServiceIdentifier<InlineSpecs<TextAttributes>>;
} {
  if (typeof nameOrSpec === 'string') {
    const identifier =
      InlineSpecIdentifier<InlineSpecs<TextAttributes>>(nameOrSpec);
    return {
      identifier,
      setup: di => {
        di.addImpl(identifier, provider => getSpec!(provider));
      },
    };
  }
  const identifier = InlineSpecIdentifier<InlineSpecs<TextAttributes>>(
    nameOrSpec.name as string
  );
  return {
    identifier,
    setup: di => {
      di.addImpl(identifier, nameOrSpec);
    },
  };
}

/**
 * Inline specs a HOST contributes (a mark or an embed whose data the host
 * owns). Kept apart from `InlineSpecIdentifier` because an inline manager
 * resolves its specs by an explicit list of identifiers: a host spec
 * registered with `InlineSpecExtension` would never be looked up, and the
 * manager's schema would strip its attribute. A manager built with
 * `hostSpecs: true` (the default one in `@labre/affine-inline-preset`)
 * appends every spec registered here after its built-in list.
 */
export const HostInlineSpecIdentifier = createIdentifier<unknown>(
  'AffineHostInlineSpec'
);

export function HostInlineSpecExtension<
  TextAttributes extends BaseTextAttributes,
>(
  name: string,
  getSpec: (provider: ServiceProvider) => InlineSpecs<TextAttributes>
): ExtensionType & {
  identifier: ServiceIdentifier<InlineSpecs<TextAttributes>>;
} {
  const identifier =
    HostInlineSpecIdentifier<InlineSpecs<TextAttributes>>(name);
  return {
    identifier,
    setup: di => {
      di.addImpl(identifier, provider => getSpec(provider));
    },
  };
}
