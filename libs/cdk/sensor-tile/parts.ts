import { ownPart, ownParts } from "../gestures/index.tsx";

const TILE = "[data-sensor-tile]";

/** The two places for words on a tile. */
export type WordPlace = "value" | "note";

/** The elements of one tile. Each is looked up when it is needed: an app may leave it out or draw it later. */
export interface SensorParts {
  /** Finds a part by the name in its `data-sensor-…` attribute. */
  find(name: string): HTMLElement | null;
  /** The element our words go into: the place itself, or a piece of it between content of the app. */
  text(name: WordPlace): HTMLElement | null;
  /** The time from its left edge to its right one. Without a plot the whole tile is the time. */
  readonly plot: HTMLElement;
  /** What moves in the plot so that the line is bright up to the finger. */
  readonly window: HTMLElement | null;
  /** Holds the bright copy of the line, inside of the window. */
  readonly copy: HTMLElement | null;
  /** The two waves on top of the water. */
  readonly waves: HTMLElement[];
}

/** Finds the parts of a tile, never those of another tile inside of it. */
export function createParts(root: HTMLElement): SensorParts {
  const parts: SensorParts = {
    find: (name) => ownPart(root, TILE, `[data-sensor-${name}]`),
    text(name) {
      const place = parts.find(name);
      return place?.hasAttribute(`data-sensor-${name}-text`) ? place : parts.find(`${name}-text`);
    },
    get plot() {
      return parts.find("plot") ?? root;
    },
    get window() {
      return parts.find("window");
    },
    get copy() {
      return (parts.window?.firstElementChild ?? null) as HTMLElement | null;
    },
    get waves() {
      return ownParts(root, TILE, "[data-sensor-wave]");
    },
  };
  return parts;
}
