/**
 * An appointment's lifecycle: a web booking is born pending and is confirmed or cancelled;
 * completed and cancelled are final; a mistaken no-show goes back to confirmed. fi-php's
 * `FreeIntelligence\Appointment\Status` mirrors it, both held to contracts/appointment.vectors.json.
 */
declare const APPOINTMENT_STATUSES: readonly ["pending", "confirmed", "completed", "cancelled", "no_show"];
type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
declare const APPOINTMENT_TRANSITIONS: Readonly<Record<AppointmentStatus, readonly AppointmentStatus[]>>;
/** Whether an appointment in `from` may move to `to`. */
declare function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean;
/**
 * The statuses the front desk may set by hand. Confirming is the patient's act, and a no-show
 * can only be recorded once the appointment has started.
 *
 * @param start the appointment's start, ISO or Date
 * @param now the moment the desk looks
 */
declare function deskTransitions(status: AppointmentStatus, start: string | Date, now: Date): AppointmentStatus[];

export { APPOINTMENT_STATUSES, APPOINTMENT_TRANSITIONS, type AppointmentStatus, canTransition, deskTransitions };
