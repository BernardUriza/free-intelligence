export interface SpeakButtonProps {
  /** Text to speak. */
  content: string;
  /** Voice id (e.g. "nova"); shown in the tooltip. */
  voice?: string;
  /** Whether this is a user message (lets the player offer voice selection). */
  isUserMessage?: boolean;
  /** Open/play handler — provided by the app's audio player. */
  onOpenPlayer: (text: string, voice: string, isUserMessage?: boolean) => void;
  /**
   * Synthesis in flight (B3-VOICE-FIGLASS-6): renders a spinner instead of the
   * speaker, disables the button and sets aria-busy. TTS takes seconds; a
   * silent button reads as dead and invites paid spam clicks. Wire it to
   * `useVoice.isLoading` (scoped to this message via `currentText`).
   */
  busy?: boolean;
  /**
   * The clip is already in the session cache (B3-VOICE-FIGLASS-8): clicking
   * replays instantly and bills nothing. Renders a Play icon instead of the
   * speaker so the user can tell "already generated" from "will synthesize
   * (paid, takes seconds)". Wire it to `useVoice.hasCachedAudio(content, voice)`.
   * `busy` takes precedence while a synthesis is in flight.
   */
  cached?: boolean;
  /** Size preset (drives default padding + icon size). */
  size?: 'xs' | 'sm' | 'md';
  /** Override the button class entirely (e.g. aurity's exact legacy string). */
  className?: string;
  /** Override the icon class. */
  iconClassName?: string;
  /** Override the tooltip (default: "Escuchar (<voice>)"). */
  title?: string;
  /** Tooltip while busy (default: "Generando audio…"). */
  busyTitle?: string;
  /** Tooltip when the clip is cached (default: "Reproducir (ya generado)"). */
  cachedTitle?: string;
}
export declare function SpeakButton({ content, voice, isUserMessage, onOpenPlayer, busy, cached, size, className, iconClassName, title, busyTitle, cachedTitle }: SpeakButtonProps): import("react").JSX.Element;