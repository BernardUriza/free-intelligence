/**
 * useAudioAnalysis Hook
 *
 * Analiza el nivel de audio en tiempo real usando Web Audio API.
 * Incluye detección de silencio y control de ganancia.
 * Extraído de ConversationCapture durante refactoring incremental.
 *
 * @example
 * const { audioLevel, isSilent } = useAudioAnalysis(stream, {
 *   silenceThreshold: 5,
 *   gain: 2.5,
 *   isActive: isRecording
 * });
 */
interface AudioAnalysisConfig {
  silenceThreshold?: number;
  gain?: number;
  isActive: boolean;
  /** How many frequency bands to expose for a bar visualizer. Default 24. */
  bandCount?: number;
}
interface UseAudioAnalysisReturn {
  audioLevel: number;
  isSilent: boolean;
  /**
   * Normalized (0..1) frequency bands, downsampled from the analyser's spectrum
   * to `bandCount` entries. Empty + zeroed while inactive. Feed straight to
   * AudioVisualizer `levels` for a live equalizer that reacts to the voice's
   * pitch, not just its volume.
   */
  bands: number[];
}
export declare function useAudioAnalysis(stream: MediaStream | null, config: AudioAnalysisConfig): UseAudioAnalysisReturn;
export {};