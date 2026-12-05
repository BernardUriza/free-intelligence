export interface ScrollToBottomButtonProps {
  onClick: () => void;
  /** Accessible label. Default: "Ir al final". */
  label?: string;
  /** Visual class. When set, the default skin is dropped (placement stays). */
  className?: string;
  /** Icon class. */
  iconClassName?: string;
}
export declare function ScrollToBottomButton({ onClick, label, className, iconClassName }: ScrollToBottomButtonProps): import("react").JSX.Element;