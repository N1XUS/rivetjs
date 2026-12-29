/** The parts a tracker looks for, by the name in their `data-order-…` attribute. */
type PartName =
  | "axis"
  | "detail"
  | "label"
  | "line"
  | "marks"
  | "note"
  | "road"
  | "status"
  | "stop"
  | "text"
  | "tile"
  | "time"
  | "title"
  | "window";

/** Finds a part in the tracker, a stop or a note, `null` when there is none. */
export const partIn = <T extends HTMLElement = HTMLElement>(from: HTMLElement, name: PartName): T | null =>
  from.querySelector<T>(`[data-order-${name}]`);

/** Finds the parts of one tracker, each time anew: an app may leave one out or draw it again. */
export interface OrderParts {
  /** Finds a part that stands once, `null` when there is none. */
  get(name: PartName): HTMLElement | null;
  /** Finds all stops or all places for notes, in their order. */
  all(name: "stop" | "note"): HTMLElement[];
}

/** Creates the lookup for a root. */
export function createParts(root: HTMLElement): OrderParts {
  const parts: OrderParts = {
    get: (name) => partIn(root, name),
    all: (name) => [...root.querySelectorAll<HTMLElement>(`[data-order-${name}]`)],
  };
  return parts;
}
