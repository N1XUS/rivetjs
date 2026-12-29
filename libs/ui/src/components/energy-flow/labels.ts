/** Every word of ours in the picture, for another language or another tone. */
export interface EnergyFlowLabels {
  /** Name of the sun, under its circle. */
  sun: string;
  /** Name of the battery, for a screen reader when its store is known. */
  battery: string;
  /** Name of the grid, under its circle. */
  grid: string;
  /** Name of the home, under its circle. */
  home: string;
  /** Name of the car, under its circle. */
  car: string;
  /** Power at a place: "2.4 kW". */
  power: (value: string) => string;
  /** The battery is full, the rest goes to the grid. */
  sells: string;
  /** The sun gives more than the home uses. */
  fills: string;
  /** The home needs both sun and battery. */
  shares: string;
  /** The sun is enough for the home. */
  sunOnly: string;
  /** The battery is enough for the home. */
  batteryOnly: string;
  /** Neither sun nor battery runs the home. */
  gridOnly: string;
  /** Before the sentence of a moment that is still to come. */
  expected: (text: string) => string;
  /** On the button that goes back to now. */
  now: string;
  /** Name of the control that goes through the day. */
  day: string;
}

/** Our English words, used where an app gives none. */
export const DEFAULT_LABELS: EnergyFlowLabels = {
  sun: "Sun",
  battery: "Battery",
  grid: "Grid",
  home: "Home",
  car: "Car",
  power: (value) => `${value} kW`,
  sells: "Battery full, the rest is sold",
  fills: "Sun runs the home and fills the battery",
  shares: "Sun and battery share the work",
  sunOnly: "The sun runs the home",
  batteryOnly: "The battery runs the home",
  gridOnly: "Power comes from the grid",
  expected: (text) => `Expected: ${text.charAt(0).toLowerCase()}${text.slice(1)}`,
  now: "Now",
  day: "Time of day",
};

/** Gives one of the words: from the app, or ours. */
export type EnergyLabel = <Key extends keyof EnergyFlowLabels>(key: Key) => EnergyFlowLabels[Key];
