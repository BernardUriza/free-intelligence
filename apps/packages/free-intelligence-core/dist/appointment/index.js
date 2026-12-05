// src/appointment/index.ts
/**
* An appointment's lifecycle: a web booking is born pending and is confirmed or cancelled;
* completed and cancelled are final; a mistaken no-show goes back to confirmed. fi-php's
* `FreeIntelligence\Appointment\Status` mirrors it, both held to contracts/appointment.vectors.json.
*/
const APPOINTMENT_STATUSES = [
	"pending",
	"confirmed",
	"completed",
	"cancelled",
	"no_show"
];
const APPOINTMENT_TRANSITIONS = {
	pending: ["confirmed", "cancelled"],
	confirmed: [
		"completed",
		"cancelled",
		"no_show"
	],
	completed: [],
	cancelled: [],
	no_show: ["confirmed"]
};
/** Whether an appointment in `from` may move to `to`. */
function canTransition(from, to) {
	return APPOINTMENT_TRANSITIONS[from].includes(to);
}
/**
* The statuses the front desk may set by hand. Confirming is the patient's act, and a no-show
* can only be recorded once the appointment has started.
*
* @param start the appointment's start, ISO or Date
* @param now the moment the desk looks
*/
function deskTransitions(status, start, now) {
	if (status === "pending") return ["cancelled"];
	if (status === "no_show") return ["confirmed"];
	if (status !== "confirmed") return [];
	return new Date(start).getTime() <= now.getTime() ? [
		"completed",
		"no_show",
		"cancelled"
	] : ["completed", "cancelled"];
}
export { APPOINTMENT_STATUSES, APPOINTMENT_TRANSITIONS, canTransition, deskTransitions };

//# sourceMappingURL=index.js.map