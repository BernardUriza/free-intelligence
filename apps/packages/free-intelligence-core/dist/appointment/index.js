// src/appointment/index.ts
var APPOINTMENT_STATUSES = ["pending", "confirmed", "completed", "cancelled", "no_show"];
var APPOINTMENT_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: ["confirmed"]
};
function canTransition(from, to) {
  return APPOINTMENT_TRANSITIONS[from].includes(to);
}
function deskTransitions(status, start, now) {
  if (status === "pending") return ["cancelled"];
  if (status === "no_show") return ["confirmed"];
  if (status !== "confirmed") return [];
  const started = new Date(start).getTime() <= now.getTime();
  return started ? ["completed", "no_show", "cancelled"] : ["completed", "cancelled"];
}
export {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TRANSITIONS,
  canTransition,
  deskTransitions
};
//# sourceMappingURL=index.js.map