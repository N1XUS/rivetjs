/** Every word the remote writes or speaks. */
export interface TvRemoteLabels {
  /** Name of the pad, which also says what its keys do. */
  pad: string;
  /** Name of the arrow that goes up. */
  up: string;
  /** Name of the arrow that goes down. */
  down: string;
  /** Name of the arrow that goes to the left. */
  left: string;
  /** Name of the arrow that goes to the right. */
  right: string;
  /** Name of the bar for the volume. */
  volume: string;
  /** On the bar in place of a number, while the sound is off. */
  muted: string;
  /** Name of the key that goes back. */
  back: string;
  /** Name of the key that goes to the first screen. */
  home: string;
  /** Name of the play key while nothing plays. */
  play: string;
  /** Name of the same key while something plays. */
  pause: string;
  /** Name of the key that turns the sound off. */
  mute: string;
  /** Name of the power key while the television is off. */
  powerOn: string;
  /** Name of the power key while the television is on. */
  powerOff: string;
  /** The television was asked to switch on or off. */
  asked: string;
  /** Says that the television did not answer. */
  unanswered: string;
}

/** Reads one word by its name: that of the app, or ours. Tracked for this word alone. */
export type Words = <Name extends keyof TvRemoteLabels>(name: Name) => TvRemoteLabels[Name];

export const DEFAULT_LABELS: TvRemoteLabels = {
  pad: "Touch pad. Arrow keys move, Enter plays",
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
  volume: "Volume",
  muted: "Muted",
  back: "Back",
  home: "Home",
  play: "Play",
  pause: "Pause",
  mute: "Mute",
  powerOn: "Switch on",
  powerOff: "Switch off",
  asked: "Asked, no answer yet",
  unanswered: "No answer",
};
