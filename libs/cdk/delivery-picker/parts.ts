import { ownPart, ownParts } from "../gestures/index.tsx";

const KIND = "[data-delivery-picker]";

/** The parts that stand once in a picker, by the name in their `data-delivery-…` attribute. */
type SinglePart =
  | "circle"
  | "cost"
  | "days"
  | "goal"
  | "goal-text"
  | "lit"
  | "mark"
  | "options"
  | "status"
  | "summary"
  | "value";

/** The pieces inside of one day, one option or the goal, by the name in their attribute. */
type Piece =
  | "column"
  | "detail"
  | "goal-bar"
  | "goal-text"
  | "name"
  | "number"
  | "old"
  | "old-column"
  | "price"
  | "weekday";

/** Finds the parts of one picker, each time anew: an app may leave one out, draw it later or draw it again. */
export interface DeliveryParts {
  /** Finds a part that stands once, `null` when there is none. */
  get<T extends HTMLElement = HTMLElement>(name: SinglePart): T | null;
  /** Finds the labels of all days or of all options, in their order. */
  all(name: "day" | "option"): HTMLElement[];
  /** Finds the options the chosen way uses, without the places left over. */
  seenOptions(): HTMLElement[];
}

/** Creates the lookup for a root. Parts of another picker in the content of this one do not count. */
export function createParts(root: HTMLElement): DeliveryParts {
  const parts: DeliveryParts = {
    get: (name) => ownPart(root, KIND, `[data-delivery-${name}]`),
    all: (name) => ownParts(root, KIND, `[data-delivery-${name}]`),
    seenOptions: () => parts.all("option").filter((label) => !label.hasAttribute("data-none")),
  };
  return parts;
}

/** Finds a piece of a day, an option or the goal, `null` where an app has drawn something else. */
export const pieceOf = (part: HTMLElement, name: Piece): HTMLElement | null =>
  part.querySelector<HTMLElement>(`[data-delivery-${name}]`);

/** Finds the radio button of a day or an option, which is the first field in it. */
export const radioOf = (label: HTMLElement): HTMLInputElement =>
  label.querySelector<HTMLInputElement>("input")!;
