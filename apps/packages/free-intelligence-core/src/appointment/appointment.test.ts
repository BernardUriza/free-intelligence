/** contracts/appointment.vectors.json: the lifecycle as data for fi-php's mirror. `UPDATE_VECTORS=1` refreshes `desk`. */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { canTransition, deskTransitions, type AppointmentStatus } from './index';

const path = resolve(dirname(fileURLToPath(import.meta.url)), '../../contracts/appointment.vectors.json');
const vectors = JSON.parse(readFileSync(path, 'utf8')) as {
  transitions: { name: string; from: AppointmentStatus; to: AppointmentStatus; expected: boolean }[];
  desk: { name: string; status: AppointmentStatus; start: string; now: string; expected: AppointmentStatus[] | null }[];
};
const desk = (c: (typeof vectors.desk)[number]) => deskTransitions(c.status, c.start, new Date(c.now));
if (process.env.UPDATE_VECTORS === '1') {
  for (const c of vectors.desk) c.expected = desk(c);
  writeFileSync(path, JSON.stringify(vectors, null, 1) + '\n');
}

describe('canTransition', () => {
  it.each(vectors.transitions.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(canTransition(c.from, c.to)).toBe(c.expected);
  });
});

describe('deskTransitions', () => {
  it.each(vectors.desk.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(desk(c)).toEqual(c.expected);
  });

  it('only offers transitions the lifecycle allows', () => {
    for (const c of vectors.desk) for (const to of desk(c)) expect(canTransition(c.status, to)).toBe(true);
  });
});
