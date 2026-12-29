/** Every word the blind writes or speaks. */
export interface BlindControlLabels {
  /** The blind is all the way up. Also the name of that button. */
  open: string;
  /** The button for the middle. */
  half: string;
  /** The blind is all the way down. Also the name of that button. */
  closed: string;
  /** By default "40% open", with the number in the language of the page. */
  level: (percent: string) => string;
  /** The motor is on its way up. */
  opening: string;
  /** The motor is on its way down. */
  closing: string;
  /** Name of the slats, after the name of the blind. */
  slats: string;
  /** Says that the motor did not answer. */
  unanswered: string;
  /** On the button that asks again. */
  retry: string;
}

export const DEFAULT_LABELS: BlindControlLabels = {
  open: "Open",
  half: "Half",
  closed: "Closed",
  level: (percent) => `${percent} open`,
  opening: "Going up",
  closing: "Coming down",
  slats: "Slats",
  unanswered: "No answer",
  retry: "Try again",
};
