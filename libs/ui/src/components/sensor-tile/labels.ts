/** Every word of the tile, for another language or another tone. */
export interface SensorTileLabels {
  /** At rest: the worst moment of the time. */
  worst: (value: string, time: string) => string;
  /** At rest, when no limit was crossed. */
  fine: string;
  /** The value of something that is on. */
  on: string;
  /** The value of something that is off. */
  off: string;
  /** At rest: when it was last on. */
  last: (time: string) => string;
  /** At rest, for something that was never on. */
  never: string;
  /** The value when the sensor said nothing at that moment. */
  unknown: string;
  /** Name of the control that reads the history. */
  history: (name: string) => string;
  /** For a screen reader: a value and its time. */
  reading: (value: string, time: string) => string;
  /** Under an alarm after the action was asked. */
  asked: string;
  /** Under an alarm when nothing came back. */
  unanswered: string;
  /** On the button of an alarm that got no answer. */
  retry: string;
}

/** Our English words, used where an app gives none. */
export const DEFAULT_LABELS: SensorTileLabels = {
  worst: (value, time) => `${value} at ${time}`,
  fine: "Fine all day",
  on: "On",
  off: "Off",
  last: (time) => `Last at ${time}`,
  never: "Nothing all day",
  unknown: "No data",
  history: (name) => `${name}, history`,
  reading: (value, time) => `${value}, ${time}`,
  asked: "Asked, no answer yet",
  unanswered: "No answer",
  retry: "Try again",
};
