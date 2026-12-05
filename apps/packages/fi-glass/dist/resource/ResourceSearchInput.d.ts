export interface ResourceSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Required: a search box with no accessible name is unusable by a screen reader. */
  ariaLabel: string;
  className?: string;
}
export declare function ResourceSearchInput({ value, onChange, placeholder, ariaLabel, className }: ResourceSearchInputProps): import("react").JSX.Element;
/**
 * Case- and accent-insensitive substring match over the fields a consumer names.
 *
 * Accent folding is not a nicety here: typing "papeleria" must find "Papelería",
 * and a Spanish-speaking user on a phone keyboard routinely omits the accent.
 * An empty query matches everything rather than nothing.
 */
export declare function filterByQuery<T>(items: T[], query: string, fields: (item: T) => (string | undefined)[]): T[];