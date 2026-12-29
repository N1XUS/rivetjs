/** The words of the pad, to replace with those of your language. */
export interface LightPadLabels {
  /** Names the kind of light that goes from warm to cool. */
  white: string;
  /** Names the kind of light with one color. */
  color: string;
  /** Names the kind of light with three colors. */
  gradient: string;
  /** Names the three kinds of light together, for screen readers. */
  modes: string;
  /** Names the dot on the field, for screen readers. */
  light: string;
  /** Names the list of ready lights, for screen readers. */
  presets: string;
  /** Names the slider that makes the lamp brighter or darker. */
  brightness: string;
  /** Writes a white tone that has no name, with its kelvin. */
  kelvin: (kelvin: number) => string;
  /** Names a gradient that is not one of the ready ones. */
  ownGradient: string;
  /** Stands under the name when the lamp did not answer. */
  unanswered: string;
  /** On the button that asks the lamp once more. */
  retry: string;
}

export const DEFAULT_LABELS: LightPadLabels = {
  white: "White",
  color: "Color",
  gradient: "Gradient",
  modes: "Kind of light",
  light: "Light",
  presets: "Ready lights",
  brightness: "Brightness",
  kelvin: (kelvin) => `${kelvin} K`,
  ownGradient: "Your gradient",
  unanswered: "Didn’t answer",
  retry: "Try again",
};
