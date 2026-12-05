/**
 * Shared Recording Component Types
 *
 * Common types and configurations for recording UI components.
 * Used by: RecordingControls, VoiceMicButton, and future recording UIs.
 */
/**
 * Universal recording state enum.
 * All recording components should use these states.
 */
export type RecordingStateType = 'idle' | 'starting' | 'recording' | 'pausing' | 'paused' | 'resuming' | 'processing' | 'stopping' | 'finalized';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';
export interface ButtonSizeConfig {
  button: string;
  icon: string;
  ring?: string;
}
export declare const BUTTON_SIZES: Record<ButtonSize, ButtonSizeConfig>;
export type ColorTheme = 'medical' | 'chat' | 'minimal';
export interface StateColors {
  idle: string;
  starting: string;
  recording: string;
  pausing: string;
  paused: string;
  resuming: string;
  processing: string;
  stopping: string;
  finalized: string;
}
export declare const COLOR_THEMES: Record<ColorTheme, StateColors>;
export type PulseStyle = 'none' | 'ping' | 'rings' | 'vad';
export interface PulseConfig {
  style: PulseStyle;
  color?: string;
  audioLevel?: number;
  isSilent?: boolean;
}
export interface StatusTextConfig {
  idle: string;
  starting: string;
  recording: string;
  pausing: string;
  paused: string;
  resuming: string;
  processing: string;
  stopping: string;
  finalized: string;
}
export declare const STATUS_TEXT_ES: StatusTextConfig;
export declare const STATUS_TEXT_EN: StatusTextConfig;