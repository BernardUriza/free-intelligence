/**
 * conversationToMarkdown — la conversación como un archivo que alguien se lleva.
 *
 * Función pura sobre el record: sin React, sin navegador, sin descarga. Quien
 * quiera entregarlo (un Blob en el browser, un archivo en disco, un adjunto de
 * correo) pone ESA parte; aquí sólo vive la forma del documento, que es lo que
 * se repite en cada shell.
 *
 * Markdown y no PDF ni HTML porque el destino real es seguir trabajando: se
 * pega en un cuaderno digital, se abre en cualquier editor, se lee tal cual en
 * texto plano si no hay nada más a la mano.
 */
import { ConversationRecord } from "./record.js";
export interface ConversationMarkdownOptions {
  /** Cómo se nombra a cada lado. Default: `Tú` / `Asistente`. */
  labels?: {
    user?: string;
    assistant?: string;
  };
  /** Línea de procedencia bajo el título (de dónde salió esta conversación). */
  source?: string;
}
/** El documento completo, listo para escribir a un archivo `.md`. */
export declare function conversationToMarkdown(record: ConversationRecord, options?: ConversationMarkdownOptions): string;
/**
 * Un nombre de archivo seguro derivado del título.
 *
 * Los títulos vienen del primer mensaje del usuario, así que traen de todo:
 * `/`, `:`, saltos de línea, emoji. Un nombre sin sanear rompe la descarga en
 * silencio o crea directorios que nadie pidió.
 */
export declare function conversationFileName(record: ConversationRecord): string;