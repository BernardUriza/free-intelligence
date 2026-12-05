/**
 * fi-glass · una sección de lista dentro de un workspace.
 *
 * Cabecera (título + una acción) sobre filas de (título, meta). No sabe qué se
 * lista: og118 pone ahí las conversaciones de un proyecto, y el módulo no
 * aprende esa palabra. El estado vacío y el de carga son `children` del
 * consumidor — un componente que trae su propio "no hay nada todavía" ya
 * aprendió un idioma.
 */
import { ReactNode } from "react";
export interface ResourceListSectionProps {
  /** Un string se envuelve en `<h2>`; un nodo se usa tal cual. */
  title: ReactNode;
  /** Control al final de la fila de cabecera (p. ej. "nuevo"). */
  actionSlot?: ReactNode;
  children: ReactNode;
  /** Etiqueta accesible de la sección. */
  ariaLabel?: string;
  className?: string;
}
export declare function ResourceListSection({ title, actionSlot, children, ariaLabel, className }: ResourceListSectionProps): import("react").JSX.Element;
export interface ResourceListItemsProps {
  children: ReactNode;
  className?: string;
}
export declare function ResourceListItems({ children, className }: ResourceListItemsProps): import("react").JSX.Element;
export interface ResourceListRowProps {
  title: ReactNode;
  /** Columna derecha: fecha relativa, conteo, estado. Ya formateada por el consumidor. */
  meta?: ReactNode;
  onSelect?: () => void;
  className?: string;
}
export declare function ResourceListRow({ title, meta, onSelect, className }: ResourceListRowProps): import("react").JSX.Element;