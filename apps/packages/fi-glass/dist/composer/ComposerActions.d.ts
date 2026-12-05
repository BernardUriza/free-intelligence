import { MenuAction } from "../menu/ActionMenu.js";
export type ComposerAction = MenuAction;
export interface ComposerActionsProps {
  actions: ComposerAction[];
  /** Disable the trigger (a turn is streaming, the composer is disabled). */
  disabled?: boolean;
  /** aria-label/title of the trigger. Default: "Añadir". */
  label?: string;
  className?: string;
  iconClassName?: string;
  menuClassName?: string;
  itemClassName?: string;
}
export declare function ComposerActions({ actions, disabled, label, className, iconClassName, menuClassName, itemClassName }: ComposerActionsProps): import("react").JSX.Element;