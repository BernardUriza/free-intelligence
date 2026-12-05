/**
 * An appointment's lifecycle: a web booking is born pending and is confirmed or cancelled;
 * completed and cancelled are final; a mistaken no-show goes back to confirmed. fi-php's
 * `FreeIntelligence\Appointment\Status` mirrors it, both held to contracts/appointment.vectors.json.
 */
export declare const APPOINTMENT_STATUSES: readonly ["pending", "confirmed", "completed", "cancelled", "no_show"];
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export declare const APPOINTMENT_TRANSITIONS: Readonly<Record<AppointmentStatus, readonly AppointmentStatus[]>>;
/** Whether an appointment in `from` may move to `to`. */
export declare function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean;
/**
 * The statuses the front desk may set by hand. Confirming is the patient's act, and a no-show
 * can only be recorded once the appointment has started.
 *
 * @param start the appointment's start, ISO or Date
 * @param now the moment the desk looks
 */
export declare function deskTransitions(status: AppointmentStatus, start: string | Date, now: Date): AppointmentStatus[];