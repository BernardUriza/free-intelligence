export interface MessageReactionsProps {
  reactions: string[] | undefined;
  className?: string;
  chipClassName?: string;
  /** Accessible label for the row. Default: "Reacciones". */
  ariaLabel?: string;
}
export declare function MessageReactions({ reactions, className, chipClassName, ariaLabel }: MessageReactionsProps): import("react").JSX.Element | null;