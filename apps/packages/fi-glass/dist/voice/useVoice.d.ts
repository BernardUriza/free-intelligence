import { VoiceAdapter } from "@free-intelligence/core";
export interface UseVoiceOptions {
  /** Called when synthesis fails (app decides logging/reporting). */
  onError?: (error: unknown, context: string) => void;
}
export interface UseVoiceReturn {
  isOpen: boolean;
  isLoading: boolean;
  audioUrl: string | null;
  voiceName: string;
  isUserMessage: boolean;
  currentVoice: string;
  currentText: string;
  generateAudio: (text: string, voice?: string, isUser?: boolean) => Promise<void>;
  changeVoice: (newVoice: string) => Promise<void>;
  close: () => void;
  /**
   * Whether `text` (+`voice`, default 'nova') is already in the session cache —
   * i.e. clicking Speak would replay instantly and bill nothing. Lets the UI
   * tell "will synthesize (paid, seconds)" apart from "already generated"
   * (B3-VOICE-FIGLASS-8). Render-time freshness is guaranteed by the state
   * updates every synthesis already makes (isLoading/audioUrl).
   */
  hasCachedAudio: (text: string, voice?: string) => boolean;
}
export declare function useVoice(adapter: VoiceAdapter | undefined, opts?: UseVoiceOptions): UseVoiceReturn;