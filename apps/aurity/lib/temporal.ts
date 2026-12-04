import '@/polyfills';
import { clinicZone } from '@free-intelligence/core/availability';

declare const Temporal: any;

export function getClinicTimeZone(): string {
  return clinicZone(process.env.CLINIC_TZ || process.env.NEXT_PUBLIC_CLINIC_TZ);
}

export const TemporalAPI = Temporal;
