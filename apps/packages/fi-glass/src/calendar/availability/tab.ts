import type { AvailabilityForm } from './useAvailabilityForm';

export interface AvailabilityTabProps {
  form: AvailabilityForm;
  disabled?: boolean;
  /** An IANA zone: today, past exceptions and the preview follow its clock, not the browser's. */
  zone?: string;
}
