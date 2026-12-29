import type { LayeredCardPosition } from "@rivetjs/cdk/layered-card";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { LayeredCardLabels } from "./labels.ts";

/** What `useLayeredCard()` returns, and what the functions for `bar` and `LayeredCard.Title` get. */
export interface LayeredCardState {
  /** Where the card is, or is on its way to. */
  position: () => LayeredCardPosition;
  /** Moves the card, as a person would: `onPositionChange` is asked. */
  go: (position: LayeredCardPosition) => void;
  /** Whether it is loading, with the ring in sight. */
  isRefreshing: () => boolean;
  /** Loads with `onRefresh`, as after a pull. */
  refresh: () => void;
}

/** What the root shares with its parts, more than an app gets. */
interface LayeredCardContextValue {
  /** Position and actions, as an app gets them. */
  state: LayeredCardState;
  /** Whether the card can load, so that it has a ring. */
  hasRefresh: boolean;
  /** The position it begins with, for the first markup. */
  first: LayeredCardPosition;
  /** What the app draws in place of the ring. */
  indicator: () => Content;
  /** Looks up a text: the one of the app, or ours. */
  word: (key: keyof LayeredCardLabels) => string;
  /** Opens or closes the card, or brings it back. */
  toggle: () => void;
}

export const LayeredCardContext = createContext<LayeredCardContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useLayer = (part: string): LayeredCardContextValue => {
  const context = useContext(LayeredCardContext);
  if (!context) throw new Error(`${part} outside LayeredCard`);
  return context;
};

/** Position and actions of the card, for your own parts inside a `LayeredCard`. */
export const useLayeredCard = (): LayeredCardState => useLayer("useLayeredCard()").state;
