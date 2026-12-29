import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { TourLabels } from "./labels.ts";

/** What `useTour()` gives, and what functions in the note get. */
export interface TourState {
  /** The step the note shows. */
  step: () => TourStep;
  /** Its place among the steps that are shown, from 0. */
  index: () => number;
  /** How many steps have something to light up. */
  count: () => number;
  /** Tells whether nothing comes before this step. */
  isFirst: () => boolean;
  /** Tells whether nothing comes after this step. */
  isLast: () => boolean;
  /** Goes one step on. On the last step it ends the tour. */
  next: () => void;
  /** Goes one step back, and does nothing on the first. */
  back: () => void;
  /** Ends the tour before its last step was confirmed. */
  close: () => void;
}

/** One stop of the tour: what is lit, and what the note says about it. */
export interface TourStep {
  /** A selector, or a function that finds the element. A target that is not on the page or cannot be seen is skipped. */
  target: string | (() => Element | null | undefined);
  /** Two or three words that name what is lit. */
  title: Content | ((tour: TourState) => Content);
  /** One sentence that says what it is for. */
  text?: Content | ((tour: TourState) => Content);
  /** Below the text: a picture, a link, a field. Write a function, so that it is made when the step comes. */
  children?: Content | ((tour: TourState) => Content);
}

/** What the root shares with the parts in the note, more than an app gets. */
export interface TourContextValue {
  /** The step and the ways on, as apps get them. */
  state: TourState;
  /** Start of the ids of title and text, which name the note. */
  id: string;
  /** The steps that are shown, by their index in `steps`. */
  there: () => readonly number[];
  /** The step the note shows, by its index in `steps`. */
  shown: () => number;
  /** Looks up a text: the one of the app, or ours. */
  word: <K extends keyof TourLabels>(key: K) => TourLabels[K];
  /** Focuses the button that keeps the focus from step to step. */
  focusNext: () => void;
}

export const TourContext = createContext<TourContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const tourOf = (part: string): TourContextValue => {
  const tour = useContext(TourContext);
  if (!tour) throw new Error(`${part} outside Tour`);
  return tour;
};

/** The tour, for anything in the note: which step it is, and the ways on. */
export const useTour = (): TourState => tourOf("useTour").state;
