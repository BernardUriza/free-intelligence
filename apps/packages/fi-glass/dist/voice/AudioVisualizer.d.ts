/**
 * fi-glass · AudioVisualizer — reusable audio-level graphic (bars / pulse).
 *
 * The visual half of the voice UX that AURITY had baked into its clinical
 * capture screen: animated bars and pulsing rings that react to audio level.
 * Extracted here as a pure, presentational primitive so any surface — a TTS
 * player, a recording composer, a future shell — can render levels without
 * pulling in Web Audio, a microphone, or the network.
 *
 * Deliberately data-driven: it renders whatever normalized `levels` (0..1) it
 * is handed. Real consumers feed it analyser output (e.g. `useAudioAnalysis`
 * scaled to 0..1); tests feed it a fixed array. No effects, no timers, no
 * randomness — same props in, same DOM out — so it is unit-testable with static
 * rendering and never depends on a live mic.
 *
 * Accessibility: it is a non-interactive graphic, exposed as role="img" with a
 * label so assistive tech announces it as a single "audio level" image rather
 * than a pile of empty divs.
 */
export type AudioVisualizerVariant = 'bars' | 'pulse';
export interface AudioVisualizerProps {
  /**
   * Normalized amplitude samples in [0, 1]. Out-of-range values are clamped.
   * For `bars`, each sample is one bar; for `pulse`, the peak drives the ring.
   */
  levels: number[];
  /** Visual style. Default 'bars'. */
  variant?: AudioVisualizerVariant;
  /**
   * Whether the source is actively producing audio. When false the graphic
   * renders at rest (flat bars / collapsed pulse) regardless of `levels`, so a
   * paused player or an idle mic reads as silent.
   */
  active?: boolean;
  /**
   * For `bars`: force a fixed bar count, resampling `levels` to fit. Defaults to
   * `levels.length`. Lets a surface keep a stable bar count across frames.
   */
  barCount?: number;
  /** Accessible label. Default 'Visualizador de nivel de audio'. */
  label?: string;
  /** Wrapper class. */
  className?: string;
  /** Per-bar class (bars variant). */
  barClassName?: string;
  /** Fill color applied inline (bars background / pulse border). */
  color?: string;
}
/** Clamp to [0,1] and drop non-finite values to 0. Pure + exported for tests. */
export declare function normalizeLevels(levels: number[]): number[];
/**
 * Resample an array to exactly `count` points by nearest-index sampling. Pure +
 * exported so the resampling rule is unit-tested. Returns zeros for count<=0.
 */
export declare function resampleLevels(levels: number[], count: number): number[];
export declare function AudioVisualizer({ levels, variant, active, barCount, label, className, barClassName, color }: AudioVisualizerProps): import("react").JSX.Element;