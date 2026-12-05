export interface CopyButtonProps {
  /** Text to copy to the clipboard. */
  content: string;
  /** Called if the Clipboard API rejects (default: silent). */
  onError?: (error: unknown) => void;
  /** Override the button base class. */
  className?: string;
  /** Override the idle-state class. */
  idleClassName?: string;
  /** Override the copied-state class. */
  activeClassName?: string;
  /** Override the icon class. */
  iconClassName?: string;
  /** Tooltip/label before copy (default: "Copiar"). */
  copyLabel?: string;
  /** Tooltip/label after copy (default: "Copiado"). */
  copiedLabel?: string;
  /** Milliseconds before the check resets to copy (default: 2000). */
  resetMs?: number;
}
export declare const CopyButton: import("react").NamedExoticComponent<CopyButtonProps>;