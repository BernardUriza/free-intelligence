/**
 * VoiceMicButton Component
 *
 * Compact microphone button for chat with VAD (Voice Activity Detection).
 * Uses shared recording primitives from ./recording.
 *
 * Features:
 * - VAD rings that respond to audio level
 * - Color feedback: green (voice), red (silent)
 * - Compact design for chat toolbar
 * - Recording timer display
 *
 * Refactored: 2025-12-11 - Uses shared recording primitives
 */
interface VoiceMicButtonProps {
  isRecording: boolean;
  isTranscribing: boolean;
  audioLevel: number;
  isSilent: boolean;
  recordingTime: number;
  onStart: () => void;
  onStop: () => void;
  className?: string;
}
export declare function VoiceMicButton({ isRecording, isTranscribing, audioLevel, isSilent, recordingTime, onStart, onStop, className }: VoiceMicButtonProps): import("react").JSX.Element;
export {};