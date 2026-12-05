/**
 * Concatenate same-format PCM WAV blobs into one WAV.
 *
 * A single segment is returned as-is (no parse, no copy) — the common case
 * when the user never paused. Throws if segments disagree on sample rate,
 * channels, or bit depth: that would splice garbage, and the recorder pins
 * one format for the whole session, so a mismatch is a bug upstream.
 */
export declare function mergeWavBlobs(blobs: Blob[]): Promise<Blob>;