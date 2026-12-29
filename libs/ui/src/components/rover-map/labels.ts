import type { HomeMapPlace } from "@rivetjs/cdk/home-plan";

/** Every word of ours on the map, for another language or another tone. */
export interface RoverMapLabels {
  /** Name of the switch between robots, for a screen reader. */
  robots: string;
  /** In front of the start. `place` is `"garden"` for a mower. */
  choose: (place: HomeMapPlace) => string;
  /** In front of the start, once rooms are chosen. */
  chosen: (count: number, place: HomeMapPlace, minutes: string | undefined) => string;
  /** While it works in a room. */
  working: (part: string, left: string | undefined) => string;
  /** While somebody has stopped it. */
  waiting: (part: string) => string;
  /** Used without a `problem` of the robot. */
  caught: string;
  /** Why and where it is caught. */
  caughtIn: (problem: string, part: string) => string;
  /** While it drives to its dock. */
  back: string;
  /** Once everything it was asked is done. */
  done: (minutes: string | undefined, area: number | undefined) => string;
  /** When nothing came back from the robot. */
  unanswered: string;
  /** On the button that starts it. */
  start: string;
  /** On the same button while it works. */
  pause: string;
  /** On the same button after a pause. */
  goOn: string;
  /** On the button that sends it home. */
  dock: string;
  /** Name of a room that was chosen, for a screen reader. */
  nth: (part: string, n: number) => string;
}

/** What a robot does one after another: rooms, or lawns for a mower. */
const nounOf = (count: number, place: HomeMapPlace): string => {
  const one = place === "garden" ? "lawn" : "room";
  return count === 1 ? one : `${one}s`;
};

/** Our English words, used where an app gives none. */
export const DEFAULT_LABELS: RoverMapLabels = {
  robots: "Robot",
  choose: (place) => (place === "garden" ? "Tap the lawns to mow" : "Tap the rooms to clean"),
  chosen: (count, place, minutes) => `${count} ${nounOf(count, place)}${minutes ? `, about ${minutes}` : ""}`,
  working: (part, left) => `${part}${left ? `, ${left} left` : ""}`,
  waiting: (part) => (part ? `Waits: ${part}` : "Waits"),
  caught: "Caught",
  caughtIn: (problem, part) => `${problem}: ${part}`,
  back: "On its way back",
  done(minutes, area) {
    const ground = area === undefined ? "" : `${area} m²`;
    return ["Done", [ground, minutes].filter(Boolean).join(" in ")].filter(Boolean).join(": ");
  },
  unanswered: "The robot did not answer",
  start: "Start",
  pause: "Pause",
  goOn: "Go on",
  dock: "Back to dock",
  nth: (part, n) => `${part}, number ${n}`,
};

/** Gives one of the words: from the app, or ours. */
export type RoverLabel = <Key extends keyof RoverMapLabels>(key: Key) => RoverMapLabels[Key];
