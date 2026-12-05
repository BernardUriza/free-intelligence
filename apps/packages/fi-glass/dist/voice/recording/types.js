// src/voice/recording/types.ts
const BUTTON_SIZES = {
	sm: {
		button: "rec-btn-sm",
		icon: "rec-icon-sm",
		ring: "rec-ring-sm"
	},
	md: {
		button: "rec-btn-md",
		icon: "rec-icon-md",
		ring: "rec-ring-md"
	},
	lg: {
		button: "rec-btn-lg",
		icon: "rec-icon-lg",
		ring: "rec-ring-lg"
	},
	xl: {
		button: "rec-btn-xl",
		icon: "rec-icon-xl",
		ring: "rec-ring-xl"
	}
};
const COLOR_THEMES = {
	medical: {
		idle: "rec-theme-medical-idle",
		starting: "rec-theme-medical-starting",
		recording: "rec-theme-medical-recording",
		pausing: "rec-theme-medical-pausing",
		paused: "rec-theme-medical-paused",
		resuming: "rec-theme-medical-resuming",
		processing: "rec-theme-medical-processing",
		stopping: "rec-theme-medical-stopping",
		finalized: "rec-theme-medical-finalized"
	},
	chat: {
		idle: "rec-theme-chat-idle",
		starting: "rec-theme-chat-starting",
		recording: "rec-theme-chat-recording",
		pausing: "rec-theme-chat-pausing",
		paused: "rec-theme-chat-paused",
		resuming: "rec-theme-chat-resuming",
		processing: "rec-theme-chat-processing",
		stopping: "rec-theme-chat-stopping",
		finalized: "rec-theme-chat-finalized"
	},
	minimal: {
		idle: "rec-theme-minimal-idle",
		starting: "rec-theme-minimal-starting",
		recording: "rec-theme-minimal-recording",
		pausing: "rec-theme-minimal-pausing",
		paused: "rec-theme-minimal-paused",
		resuming: "rec-theme-minimal-resuming",
		processing: "rec-theme-minimal-processing",
		stopping: "rec-theme-minimal-stopping",
		finalized: "rec-theme-minimal-finalized"
	}
};
const STATUS_TEXT_ES = {
	idle: "Presiona para comenzar",
	starting: "Iniciando...",
	recording: "Grabando...",
	pausing: "Pausando...",
	paused: "Pausado",
	resuming: "Reanudando...",
	processing: "Procesando...",
	stopping: "Finalizando...",
	finalized: "Completado"
};
const STATUS_TEXT_EN = {
	idle: "Press to start",
	starting: "Starting...",
	recording: "Recording...",
	pausing: "Pausing...",
	paused: "Paused",
	resuming: "Resuming...",
	processing: "Processing...",
	stopping: "Stopping...",
	finalized: "Complete"
};
export { BUTTON_SIZES, COLOR_THEMES, STATUS_TEXT_EN, STATUS_TEXT_ES };

//# sourceMappingURL=types.js.map