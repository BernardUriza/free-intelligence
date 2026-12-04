/**
 * An appointment's lifecycle: a web booking is born pending and is confirmed or cancelled;
 * completed and cancelled are final; a mistaken no-show goes back to confirmed. fi-php's
 * `FreeIntelligence\Appointment\Status` mirrors it, both held to contracts/appointment.vectors.json.
 */

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_TRANSITIONS: Readonly<Record<AppointmentStatus, readonly AppointmentStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled', 'no_show'],
  completed: [],
  cancelled: [],
  no_show: ['confirmed'],
};

/** Whether an appointment in `from` may move to `to`. */
export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return APPOINTMENT_TRANSITIONS[from].includes(to);
}

/**
 * The statuses the front desk may set by hand. Confirming is the patient's act, and a no-show
 * can only be recorded once the appointment has started.
 *
 * @param start the appointment's start, ISO or Date
 * @param now the moment the desk looks
 */
export function deskTransitions(status: AppointmentStatus, start: string | Date, now: Date): AppointmentStatus[] {
  if (status === 'pending') return ['cancelled'];
  if (status === 'no_show') return ['confirmed'];
  if (status !== 'confirmed') return [];
  const started = new Date(start).getTime() <= now.getTime();
  return started ? ['completed', 'no_show', 'cancelled'] : ['completed', 'cancelled'];
}
