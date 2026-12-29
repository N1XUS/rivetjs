/** The words of the player. Each one that is missing stays English. */
export interface AudioPlayerLabels {
  /** Name of a player without a title. @default "Audio player" */
  player: string;
  /** Name of the round button while nothing plays. @default "Play" */
  play: string;
  /** Name of the round button while it plays. @default "Pause" */
  pause: string;
  /** Name of the button that turns the sound off. @default "Mute" */
  mute: string;
  /** Name of the button that turns the sound on. @default "Unmute" */
  unmute: string;
  /** Name of the speed button; gets the speed, e.g. 1.25, and the same as text in the language of the page. */
  speed: (rate: number, text: string) => string;
  /** Name of the slider for the time. @default "Playback position" */
  position: string;
  /** What the slider says; gets both times as text ("0:42", "2:18"). */
  positionOf: (time: string, duration: string) => string;
  /** First line when the file does not load. @default "Audio unavailable" */
  errorTitle: string;
  /** Second line when the file does not load. @default "The file could not be loaded." */
  errorDescription: string;
  /** Second line when a retry failed too. @default "The file still could not be loaded. Check your connection." */
  errorAgain: string;
  /** On the button that loads the file again. @default "Retry" */
  retry: string;
}

export const DEFAULT_LABELS: AudioPlayerLabels = {
  player: "Audio player",
  play: "Play",
  pause: "Pause",
  mute: "Mute",
  unmute: "Unmute",
  speed: (_, text) => `${text}× speed`,
  position: "Playback position",
  positionOf: (time, duration) => `${time} of ${duration}`,
  errorTitle: "Audio unavailable",
  errorDescription: "The file could not be loaded.",
  errorAgain: "The file still could not be loaded. Check your connection.",
  retry: "Retry",
};
