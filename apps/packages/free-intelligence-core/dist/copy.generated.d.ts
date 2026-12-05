export declare const COPY: {
  /** Título de un hilo sin mensaje de usuario usable (deriveConversationTitle). */
  readonly conversationDefaultTitle: "New chat";
  /** Aviso (no error) de un turno diferido: el motor sigue trabajando tras cerrar el stream. */
  readonly turnDeferredNotice: (author: string) => string;
  /** El aviso cuando la relectura acotada del hilo se agotó sin que llegara la respuesta diferida. */
  readonly turnDeferredTimeout: "La respuesta tardó más de lo normal. Vuelve a abrir este chat para verla.";
  /** Falla genérica del transporte o del motor, cuando no trae mensaje propio. */
  readonly turnFailed: "La respuesta falló. Intenta de nuevo.";
  /** El watchdog de inactividad cerró el turno. */
  readonly turnTimeout: "La respuesta tardó demasiado. Intenta de nuevo.";
  /** El turno cerró sin texto, sin reacción y sin deferred: el silencio es una falla. */
  readonly turnEmpty: "La respuesta llegó vacía. Intenta de nuevo.";
};