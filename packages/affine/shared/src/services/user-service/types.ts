import type { DateMode } from '../../utils/date-mode.js';

export type RemovedUserInfo = {
  id: string;
  removed: true;
};

export type ExistedUserInfo = {
  id: string;
  name?: string | null;
  avatar?: string | null;
  removed?: false;
};

export type AffineUserInfo = RemovedUserInfo | ExistedUserInfo;

export function isRemovedUserInfo(
  userInfo: AffineUserInfo
): userInfo is RemovedUserInfo {
  return Boolean('removed' in userInfo && userInfo.removed);
}

export function isExistedUserInfo(
  userInfo: AffineUserInfo
): userInfo is ExistedUserInfo {
  return !isRemovedUserInfo(userInfo);
}

/** A mention's date and mode, as stored (ADR 0061); both absent is no date. */
export type MentionDate = {
  /**
   * The chosen calendar day as its UTC midnight, in milliseconds: the same
   * day for every collaborator, whatever their time zone.
   */
  date?: number;
  dateMode?: DateMode;
};

/**
 * What a local gesture changed on one @-mention's date (ADR 0061), told to
 * the host so it can notify the member with the date. Ids and the date only:
 * no prose, no URL.
 */
export type MentionDateChange = MentionDate & {
  docId: string;
  /** The block whose text holds the mention. */
  blockId: string;
  /** The mentioned member's id, as stored (`mention.member`). */
  member: string;
  /** The host's notification id stored with the mention, when it has one. */
  notification?: string;
  /**
   * `date` as `YYYY-MM-DD`, present with it: the day to name in the
   * notification, with no time zone to get wrong.
   */
  day?: string;
  /** The date and mode before the change; both absent when it had none. */
  previous: MentionDate;
};
