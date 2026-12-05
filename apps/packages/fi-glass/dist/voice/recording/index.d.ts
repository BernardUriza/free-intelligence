/**
 * Recording Components - Shared UI Primitives
 *
 * Reusable components for recording functionality across the app.
 *
 * Usage:
 *   import { RecordingButton, PulseRings, RecordingTimer } from '@/components/recording';
 *
 * Components:
 * - RecordingButton: Configurable circular button
 * - PulseRings: Animated ring effects (ping, rings, vad)
 * - RecordingTimer: Time display with optional dot
 * - StatusText: Status message display
 *
 * Types & Configs:
 * - RecordingStateType: Universal state enum
 * - BUTTON_SIZES: Size configurations
 * - COLOR_THEMES: Pre-built color schemes
 * - STATUS_TEXT_ES/EN: Localized status messages
 */
import { BUTTON_SIZES, ButtonSize, ButtonSizeConfig, COLOR_THEMES, ColorTheme, PulseConfig, PulseStyle, RecordingStateType, STATUS_TEXT_EN, STATUS_TEXT_ES, StateColors, StatusTextConfig } from "./types.js";
import { RecordingButton, RecordingButtonProps } from "./RecordingButton.js";
import { PulseRings, PulseRingsProps } from "./PulseRings.js";
import { RecordingTimer, RecordingTimerProps, formatRecordingTime } from "./RecordingTimer.js";
import { StatusText, StatusTextProps } from "./StatusText.js";
export { BUTTON_SIZES, type ButtonSize, type ButtonSizeConfig, COLOR_THEMES, type ColorTheme, type PulseConfig, PulseRings, type PulseRingsProps, type PulseStyle, RecordingButton, type RecordingButtonProps, type RecordingStateType, RecordingTimer, type RecordingTimerProps, STATUS_TEXT_EN, STATUS_TEXT_ES, type StateColors, StatusText, type StatusTextConfig, type StatusTextProps, formatRecordingTime };