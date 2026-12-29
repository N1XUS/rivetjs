/** Every word of a `HomePlan`, for an app in another language. */
export interface HomePlanLabels {
  /** Name of the whole home, only for screen readers. */
  home: string;
  /** Name of the button that leaves a room. */
  back: string;
  /** Name of the same button in a house with floors. */
  backToFloor: string;
  /** Name of the button that turns the home. */
  turn: string;
  /** Name of the switch between flat and 3D. */
  view: string;
  /** The side of that switch for the home from above. */
  flat: string;
  /** The side of that switch for the standing home. */
  standing: string;
  /** What is said about a lamp without light. */
  off: string;
  /** What is said about an open door or blind. */
  open: string;
  /** What is said about a closed door or blind. */
  closed: string;
  /** What is said about a device that did not answer. */
  unanswered: string;
  /** Name of the buttons for the floors. */
  floor: string;
  /** Name of all floors at once, and of their button. */
  whole: string;
  /** The line under the name of a floor, with the lamps that are on. */
  lights: (count: number) => string;
  /** Stands there instead when devices of the floor did not answer. */
  unansweredDevices: (count: number) => string;
  /** Name of the three buttons for the zoom. */
  zoom: string;
  /** Name of the button that goes closer. */
  closer: string;
  /** Name of the button that goes farther away. */
  farther: string;
  /** Name of the button that goes back to the whole picture. */
  resetZoom: string;
}

export const DEFAULT_LABELS: HomePlanLabels = {
  home: "Home",
  back: "Whole home",
  backToFloor: "Back to the floor",
  turn: "Turn the home",
  view: "View",
  flat: "Flat",
  standing: "3D",
  off: "Off",
  open: "Open",
  closed: "Closed",
  unanswered: "No answer",
  floor: "Floor",
  whole: "Whole house",
  lights: (count) => (count ? `${count} ${count === 1 ? "light" : "lights"} on` : "All lights off"),
  unansweredDevices: (count) => `No answer from ${count === 1 ? "one device" : `${count} devices`}`,
  zoom: "Zoom",
  closer: "Closer",
  farther: "Farther",
  resetZoom: "Show everything",
};
