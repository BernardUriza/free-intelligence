import { AudioSource } from "@free-intelligence/core";
export interface AudioPlayerProps {
  /** Audio to play; when it changes the player loads the new source. */
  source?: AudioSource | null;
  /** Start playing as soon as a new source loads. Default false. */
  autoPlay?: boolean;
  /** Called on a playback/load error. */
  onError?: (error: unknown, context: string) => void;
  /** Called when the clip finishes. */
  onEnded?: () => void;
  /** Override the wrapper class. */
  className?: string;
  /** Override the button class (applies to both buttons). */
  buttonClassName?: string;
  /** Override the icon class. */
  iconClassName?: string;
}
export declare function AudioPlayer({ source, autoPlay, onError, onEnded, className, buttonClassName, iconClassName }: AudioPlayerProps): import("react").JSX.Element;