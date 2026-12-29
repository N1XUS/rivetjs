import type { SlideToConfirmState } from "@rivetjs/cdk/slide-to-confirm";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { SlideToConfirmLabels } from "./labels.ts";

/** What `useSlideToConfirm()` and function children get. */
export interface SlideToConfirmSlide {
  /** Where the bar is: at rest, waiting or done. */
  state: () => SlideToConfirmState;
  /** How far the thumb is, from `0` to `1`. */
  progress: () => number;
  /** The words for a failure, until the thumb is taken again. */
  error: () => string;
  /** Runs `onConfirm`, as if the thumb had reached the end. */
  confirm: () => void;
  /** Goes back to the start, also while it waits. */
  reset: () => void;
}

/** What the root shares with its parts, more than an app gets. */
interface SlideToConfirmContextValue {
  /** The state of the bar and the ways to change it. */
  slide: SlideToConfirmSlide;
  /** What to do, in the bar and as the name of the slider. */
  label: () => string;
  /** Looks up another text: the one of the app, or ours. */
  text: <K extends keyof SlideToConfirmLabels>(key: K) => SlideToConfirmLabels[K];
  /** Tells whether nothing can be confirmed. */
  isDisabled: () => boolean | undefined;
  /** The picture in the thumb: of the app, `null` for none, `undefined` for ours. */
  icon: () => Content | null | undefined;
  /** The picture behind the label: of the app, `null` for none, `undefined` for ours. */
  hintIcon: () => Content | null | undefined;
  /** The picture while it waits: of the app, `null` for none, `undefined` for ours. */
  waitingIcon: () => Content | null | undefined;
  /** The picture before the answer: of the app, `null` for none, `undefined` for ours. */
  doneIcon: () => Content | null | undefined;
}

export const SlideToConfirmContext = createContext<SlideToConfirmContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useBar = (part: string): SlideToConfirmContextValue => {
  const context = useContext(SlideToConfirmContext);
  if (!context) throw new Error(`${part} outside SlideToConfirm`);
  return context;
};

/** The bar around a component of yours: how far the thumb is, what the answer was, and the way to confirm or start again. */
export const useSlideToConfirm = (): SlideToConfirmSlide => useBar("useSlideToConfirm").slide;
