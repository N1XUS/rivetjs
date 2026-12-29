import type { Pair } from "../gestures/index.tsx";
import { END_NAMES } from "./parts.ts";
import type { EndIndex, GraphParts } from "./parts.ts";
import { countInRange, endsOf, priceShelf, valueOf } from "./shelf.ts";
import type { PriceRangeValue, PriceShelf } from "./shelf.ts";
import type { PriceRangeOptions } from "./types.ts";

/** A field somebody types in, and how it was before. */
export interface Editing {
  /** The end whose field has the focus. */
  end: EndIndex;
  /** What we wrote into the field last. Another text there was typed. */
  text: string;
  /** The range before somebody came to the field, for Escape. */
  before: Pair;
}

/** What all modules of the range share. */
export interface RangeState {
  /** The products in columns, on the present scale. */
  shelf: PriceShelf;
  /** The prices where the handles are, or are going. */
  goal: Pair;
  /** Whether a field shows its price as it is. One that runs shows the steps it passes. */
  isExact: [boolean, boolean];
  /** Whether a finger holds a handle or the part between them. */
  isHeld: boolean;
  /** Whether the handles are about to run: until then everything shows where they stand, not where they go. */
  isLeaving: boolean;
  /** The field somebody types in. What it says is theirs. */
  editing: Editing | undefined;
}

/** Reads the products and the range at the start. */
export function createRangeState(graph: GraphParts, options: PriceRangeOptions): RangeState {
  const shelf = priceShelf(options);
  const goal = endsOf(options.value, shelf);
  return {
    shelf,
    goal: (isOnScale(graph, shelf) && placesOnPage(graph.root, shelf, goal)) || goal,
    isExact: [true, true],
    isHeld: false,
    isLeaving: false,
    editing: undefined,
  };
}

/** Tells whether the page was drawn with this scale. */
export const isOnScale = ({ sliders }: GraphParts, { max, min }: PriceShelf): boolean =>
  sliders.every((slider) => slider.min === String(min) && slider.max === String(max));

/**
 * The app may have moved the range before this was attached. Then it begins where the handles stand on the page, and `show` moves
 * them. Gives nothing back when they stand where they belong.
 */
function placesOnPage(root: HTMLElement, { max, min }: PriceShelf, goal: Pair): Pair | undefined {
  const span = max - min;
  const [from = "", to = ""] = END_NAMES.map((end) => root.style.getPropertyValue(`--price-${end}`));
  if (!from || !to) return undefined;
  /** Tells whether a handle stands somewhere else than its price. */
  const isAway = (place: string, price: number): boolean =>
    Math.abs(Number(place) - (price - min) / span) > 0.00002;
  if (!isAway(from, goal[0]) && !isAway(to, goal[1])) return undefined;
  return [Math.round(min + Number(from) * span), Math.round(min + Number(to) * span)];
}

/** The range the handles are at or going to, with `null` for an open end. */
export const goalValue = ({ goal, shelf }: RangeState): PriceRangeValue => valueOf(goal[0], goal[1], shelf);

/** How many products there are in the range: what the app says, or what we count. */
export const countProducts = (state: RangeState, options: PriceRangeOptions): number =>
  options.count ?? countInRange(state.shelf, goalValue(state));
