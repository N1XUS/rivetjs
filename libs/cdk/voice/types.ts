/** One reading: overall level and five bands from low to high, each 0–1. */
export interface VoiceFrame {
  readonly level: number;
  readonly bands: readonly number[];
}
/** Read once per drawn frame; not a signal. */
export type VoiceSource = () => VoiceFrame;
export interface VoiceInput {
  readonly read: VoiceSource;
  stop(): void;
}
