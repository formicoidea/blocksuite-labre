import { resolveWording } from '@labre/affine-shared/adapters';
import { UserProvider } from '@labre/affine-shared/services';
import type { ServiceProvider } from '@labre/global/di';

import {
  MENTION_INACTIVE_MEMBER,
  MENTION_UNKNOWN_MEMBER,
  MENTION_UNKNOWN_NAME_FALLBACK,
} from '../translations.js';

/**
 * The words a copied or exported mention writes (#795): the same ones its
 * chip shows (`affine-mention.ts`), so a mention never copies as the single
 * space its embed stores. `@Name` for a member the host's `UserProvider`
 * resolves, the inactive-member wording for a removed one, the unknown-member
 * wording otherwise — no `UserProvider`, an unknown id, or a member still
 * loading.
 *
 * A synchronous read of what the user service already holds: a copy never
 * asks the host to fetch (`revalidateUserInfo` stays the chip's).
 */
export function mentionText(
  member: string | undefined,
  provider: ServiceProvider | undefined
): string {
  const users = provider?.getOptional(UserProvider);
  const info = member ? users?.userInfo$(member).peek() : null;
  if (!info) return resolveWording(provider, MENTION_UNKNOWN_MEMBER);
  if (info.removed) return resolveWording(provider, MENTION_INACTIVE_MEMBER);
  const name =
    info.name ?? resolveWording(provider, MENTION_UNKNOWN_NAME_FALLBACK);
  return `@${name}`;
}
