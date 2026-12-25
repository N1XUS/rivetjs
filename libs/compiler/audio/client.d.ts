// Ambient types of `?peaks` imports (`@rivetjs/compiler/audio/client`). Add it to tsconfig "types".
// The keyword goes LAST (`./note.mp3?parts=48&peaks`): an ambient module pattern has one wildcard.
declare module "*?peaks" {
  /** Loudness of equal parts of the recording, 0–1. */
  const peaks: readonly number[];
  export default peaks;
  /** Length in seconds. */
  export const duration: number;
}
declare module "*&peaks" {
  /** Loudness of equal parts of the recording, 0–1. */
  const peaks: readonly number[];
  export default peaks;
  /** Length in seconds. */
  export const duration: number;
}
