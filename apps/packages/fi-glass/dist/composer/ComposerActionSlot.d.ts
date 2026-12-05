/**
 * fi-glass · ComposerActionSlot — one control on the composer's rail
 * (B3-FIGLASS-SHELL-PRIMITIVES-1D).
 *
 * A consumer says WHAT the control is (icon, label, handler) and what it looks
 * like (`className`); the slot says how a composer control behaves — the box,
 * the touch minimum on a narrow container, the label that yields to the icon,
 * and the rail-keep contract for a control that must survive the collapse.
 */
import { ButtonHTMLAttributes, ReactNode } from "react";
import { ComposerActionVariant } from "./composerActionStyle.js";
export interface ComposerActionSlotProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** `primary` is the send-shaped square; `secondary` the outlined pill chip. */
  variant?: ComposerActionVariant;
  icon: ReactNode;
  /** Text beside the icon. Hidden on a compact composer unless the flag says otherwise. */
  label?: ReactNode;
  hideLabelWhenCompact?: boolean;
  /**
   * Keep this control reachable when the compact rail collapses — the contract
   * for something live the user must be able to stop (a call in progress).
   */
  keepWhenRailCollapses?: boolean;
  labelClassName?: string;
}
export declare function ComposerActionSlot({ variant, icon, label, hideLabelWhenCompact, keepWhenRailCollapses, className, labelClassName, type, ...rest }: ComposerActionSlotProps): import("react").JSX.Element;