import { createIdentifier } from '@labre/global/di';
import type { ExtensionType } from '@labre/store';
import type { Signal } from '@preact/signals-core';

import type { AffineUserInfo, MentionDateChange } from './types';

export interface UserService {
  userInfo$(id: string): Signal<AffineUserInfo | null>;
  isLoading$(id: string): Signal<boolean>;
  error$(id: string): Signal<string | null>; // user friendly error string
  revalidateUserInfo(id: string): void;
  /**
   * Told when a LOCAL gesture of the mention chip's popover sets, changes or
   * removes a mention's date or mode, after the write (ADR 0061), so the
   * host can notify the member with the date. The library never inserts a
   * member mention and the host notifies at insertion; a date set later is
   * the one change it cannot see. Never called on load, a remote edit, a
   * paste or an undo: nothing observes the document, the popover calls it.
   *
   * Optional: a host without it notifies nothing, and the date is still
   * stored, shown and turns red when past.
   */
  onMentionDateChange?(change: MentionDateChange): void;
}

export const UserProvider = createIdentifier<UserService>(
  'affine-user-service'
);

export function UserServiceExtension(service: UserService): ExtensionType {
  return {
    setup(di) {
      di.addImpl(UserProvider, () => service);
    },
  };
}
