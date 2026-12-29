/** Every word the tile writes or speaks. */
export interface DeviceTileLabels {
  /** The device is on and says nothing more. */
  on: string;
  /** The device is off and says nothing more. */
  off: string;
  /** Says that the device did not answer. */
  unanswered: string;
  /** Name of the button that opens it. */
  open: (name: string) => string;
  /** Name of the button that closes it. */
  close: string;
}

export const DEFAULT_LABELS: DeviceTileLabels = {
  on: "On",
  off: "Off",
  unanswered: "No answer",
  open: (name) => `${name}, details`,
  close: "Close",
};
