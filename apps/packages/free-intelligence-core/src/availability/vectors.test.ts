/**
 * contracts/availability.vectors.json, availability-day.vectors.json and membership.vectors.json:
 * the rules as data, so fi-php's mirror is held to the same results. `UPDATE_VECTORS=1 vitest run`
 * rewrites `expected` from src; without it, any drift between src and the vectors is red.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as availability from './index';
import { findGaps, validateAvailability, type DoctorAvailability } from './index';
import { addMonths, daysRemaining, isRenewalNoticeDue, membershipStatus, membershipTerm } from '../membership';

const contracts = resolve(dirname(fileURLToPath(import.meta.url)), '../../contracts');
const update = process.env.UPDATE_VECTORS === '1';

type Vectors<C> = { description: string; cases: (C & { name: string; expected: unknown })[] };

function check<C>(file: string, compute: (c: C) => unknown) {
  const path = resolve(contracts, file);
  const vectors: Vectors<C> = JSON.parse(readFileSync(path, 'utf8'));
  if (update) {
    for (const c of vectors.cases) c.expected = compute(c);
    writeFileSync(path, JSON.stringify(vectors, null, 1) + '\n');
  }
  describe(file, () => {
    it.each(vectors.cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
      expect(compute(c)).toEqual(c.expected);
    });
  });
}

check<{ availability: DoctorAvailability }>('availability.vectors.json', (c) => ({
  errors: validateAvailability(c.availability),
  gaps: findGaps(c.availability.weeklySchedule),
}));

check<{ operation: string; args: unknown[] }>('availability-day.vectors.json', (c) => {
  const operation = (availability as unknown as Record<string, (...args: unknown[]) => unknown>)[c.operation];
  if (typeof operation !== 'function') throw new Error(`core has no ${c.operation}`);
  try {
    return { result: operation(...structuredClone(c.args)) };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { error: { name: error.name, message: error.message } };
  }
});

type MembershipCase = { operation: string } & Record<string, any>;
const membership: Record<string, (c: MembershipCase) => unknown> = {
  addMonths: (c) => addMonths(c.date, c.months),
  membershipTerm: (c) => membershipTerm(c.months, c.today, c.currentEnd),
  daysRemaining: (c) => daysRemaining(c.end, c.today),
  membershipStatus: (c) => membershipStatus({ start: c.start, end: c.end, cancelled: c.cancelled, refunded: c.refunded }, c.today),
  isRenewalNoticeDue: (c) => isRenewalNoticeDue(c.end, c.today, c.noticeDays),
};
check<MembershipCase>('membership.vectors.json', (c) => membership[c.operation](c));
