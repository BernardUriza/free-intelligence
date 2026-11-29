import type { CalendarDate } from '../availability/types';

/** Inclusive on both ends: a member is covered on `start` and on `end`. */
export interface MembershipTerm {
  start: CalendarDate;
  end: CalendarDate;
}

/** `cancelled` keeps coverage until `end`; `refunded` removes it at once. */
export interface MembershipRecord extends MembershipTerm {
  cancelled: boolean;
  refunded: boolean;
}

export type MembershipStatus = 'active' | 'upcoming' | 'cancelled' | 'expired' | 'refunded';
