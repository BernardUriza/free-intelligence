import type { RecordRtcConstructor } from 'recordrtc';

// Lazy on purpose: recordrtc is an optional peer and touches browser globals at import.
export async function loadRecordRtc(): Promise<RecordRtcConstructor> {
  const mod: { default?: unknown; RecordRTC?: unknown } = await import('recordrtc');
  const candidate = mod.default ?? mod.RecordRTC ?? mod;
  if (typeof candidate !== 'function') throw new Error('RecordRTC is not available');
  return candidate as RecordRtcConstructor;
}
