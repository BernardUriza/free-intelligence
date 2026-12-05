export interface TurnErrorBannerProps {
  /** Any recoverable failure with a displayable message: a failed turn, save or
   *  sidebar action. One banner anatomy for every caller. */
  error: {
    message: string;
  };
  /** Absent for a notice: there is nothing to retry. */
  onRetry?: () => void;
  onDismiss: () => void;
  /** `error` (default) is an alert in red; `info` is a status in blue. */
  tone?: 'error' | 'info';
  className?: string;
  /** Retry button copy. Default: "Reintentar". */
  retryLabel?: string;
  /** Dismiss button copy. Default: "Descartar". */
  dismissLabel?: string;
  retryButtonClassName?: string;
  dismissButtonClassName?: string;
}
export declare function TurnErrorBanner({ error, onRetry, onDismiss, tone, className, retryLabel, dismissLabel, retryButtonClassName, dismissButtonClassName }: TurnErrorBannerProps): import("react").JSX.Element;