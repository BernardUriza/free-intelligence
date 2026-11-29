import { describe, expect, it } from 'vitest';
import {
  addMonths,
  daysRemaining,
  isRenewalNoticeDue,
  membershipStatus,
  membershipTerm,
  type MembershipRecord,
} from './index';

const membership = (changes: Partial<MembershipRecord>): MembershipRecord => ({
  start: '2026-01-01',
  end: '2026-12-31',
  cancelled: false,
  refunded: false,
  ...changes,
});

describe('addMonths', () => {
  it('keeps the day of the month', () => {
    expect(addMonths('2026-11-25', 12)).toBe('2027-11-25');
    expect(addMonths('2026-11-25', 2)).toBe('2027-01-25');
  });

  it('clamps to the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(addMonths('2026-08-31', 1)).toBe('2026-09-30');
  });

  it('rejects a date that does not exist', () => {
    expect(() => addMonths('2026-02-30', 1)).toThrow(RangeError);
    expect(() => addMonths('25/11/2026', 1)).toThrow(RangeError);
  });
});

describe('membershipTerm', () => {
  it('starts today and ends the day before the anniversary', () => {
    expect(membershipTerm(12, '2026-11-25')).toEqual({ start: '2026-11-25', end: '2027-11-24' });
    expect(membershipTerm(6, '2026-08-31', null)).toEqual({ start: '2026-08-31', end: '2027-02-27' });
  });

  it('chains a renewal to the day after the current end', () => {
    expect(membershipTerm(12, '2026-11-25', '2027-11-24')).toEqual({ start: '2027-11-25', end: '2028-11-24' });
    expect(membershipTerm(12, '2026-11-25', '2026-11-25')).toEqual({ start: '2026-11-26', end: '2027-11-25' });
  });

  it('starts today when the previous term already ended', () => {
    expect(membershipTerm(12, '2027-12-01', '2027-11-24')).toEqual({ start: '2027-12-01', end: '2028-11-30' });
  });
});

describe('daysRemaining', () => {
  it('counts calendar days and goes negative after the end', () => {
    expect(daysRemaining('2026-11-25', '2026-11-25')).toBe(0);
    expect(daysRemaining('2026-12-10', '2026-11-25')).toBe(15);
    expect(daysRemaining('2026-11-24', '2026-11-25')).toBe(-1);
    expect(daysRemaining('2027-11-24', '2026-11-25')).toBe(364);
  });
});

describe('membershipStatus', () => {
  const today = '2026-11-25';

  it('is active through its last day', () => {
    expect(membershipStatus(membership({}), today)).toBe('active');
    expect(membershipStatus(membership({ end: today }), today)).toBe('active');
  });

  it('expires the day after its end, cancelled or not', () => {
    expect(membershipStatus(membership({ end: '2026-11-24' }), today)).toBe('expired');
    expect(membershipStatus(membership({ end: '2026-11-01', cancelled: true }), today)).toBe('expired');
  });

  it('is upcoming before its start', () => {
    expect(membershipStatus(membership({ start: '2026-12-01', end: '2027-11-30' }), today)).toBe('upcoming');
  });

  it('stays cancelled until its end', () => {
    expect(membershipStatus(membership({ cancelled: true }), today)).toBe('cancelled');
  });

  it('is refunded whatever its dates or cancellation say', () => {
    expect(membershipStatus(membership({ refunded: true }), today)).toBe('refunded');
    expect(membershipStatus(membership({ end: '2026-11-01', cancelled: true, refunded: true }), today)).toBe('refunded');
    expect(membershipStatus(membership({ start: '2026-12-01', end: '2027-11-30', refunded: true }), today)).toBe('refunded');
  });
});

describe('isRenewalNoticeDue', () => {
  it('is due inside the notice window and never after the end', () => {
    expect(isRenewalNoticeDue('2026-12-10', '2026-11-25', 15)).toBe(true);
    expect(isRenewalNoticeDue('2026-12-11', '2026-11-25', 15)).toBe(false);
    expect(isRenewalNoticeDue('2026-11-25', '2026-11-25', 15)).toBe(true);
    expect(isRenewalNoticeDue('2026-11-24', '2026-11-25', 15)).toBe(false);
  });
});
