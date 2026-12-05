/**
 * fi-glass · un bloque que alterna VISTA y EDICIÓN.
 *
 * La máquina se queda en el consumidor a propósito: cuál campo, guardado async,
 * validación y qué cuenta como "cambió" son producto, no anatomía. Lo que sube
 * aquí es el marco que og118 escribía a mano DOS VECES en el mismo archivo — el
 * encabezado del workspace y el panel de instrucciones: un `<form>` cuando se
 * edita (para que Enter envíe), su fila de acciones, y la línea de error.
 *
 * Ningún string vive aquí. `submitSlot` y `cancelSlot` son controles del
 * consumidor; este módulo no sabe qué se está editando ni en qué idioma.
 */
import { FormEvent, ReactNode } from "react";
export interface EditableSectionProps {
  editing: boolean;
  /** Lo que se ve cuando NO se está editando (incluido su disparador de edición). */
  view: ReactNode;
  /** Los campos del formulario. Sólo se montan en modo edición. */
  children?: ReactNode;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  /** El control primario (enviar). Del consumidor: su etiqueta y su estilo. */
  submitSlot?: ReactNode;
  /** El control secundario (cancelar). */
  cancelSlot?: ReactNode;
  /** Mensaje de error del último intento de guardado, si lo hubo. */
  error?: ReactNode;
  className?: string;
}
export declare function EditableSection({ editing, view, children, onSubmit, submitSlot, cancelSlot, error, className }: EditableSectionProps): import("react").JSX.Element;