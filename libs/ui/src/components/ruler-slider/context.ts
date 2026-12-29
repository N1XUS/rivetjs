import type { RulerSliderController } from "@rivetjs/cdk/ruler-slider";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { RulerFormats } from "./formats.ts";
import type { RulerSliderRootProps } from "./ruler-slider.tsx";

/** The value of a ruler and the way to set it, from `useRulerSlider()`. */
export interface RulerSliderState {
  /** The value the ruler has now. */
  value: () => number;
  /** The value as the number shows it, from `formatValue`. */
  text: () => string;
  /** Whether nobody can move the ruler now. */
  isDisabled: () => boolean;
  /** Takes the ruler there, as a press on it does: `onChange` and `onChangeEnd` are called. */
  set: (value: number) => void;
}

/** What the root shares with its parts. */
export interface RulerSliderContextValue extends RulerFormats {
  /** The behaviour of the ruler, attached at its first use. */
  attach: () => RulerSliderController | undefined;
  /** The props of the root that parts draw, live. */
  root: Pick<
    RulerSliderRootProps,
    "aria-label" | "aria-labelledby" | "isDisabled" | "labelEvery" | "marks" | "name" | "unit"
  >;
  /** The value the ruler has now. */
  value: () => number;
  /** Takes the ruler to the mark nearest to a value, and reports it. */
  set: (value: number) => void;
}

export const RulerSliderContext = createContext<RulerSliderContextValue | undefined>(undefined);

/** The ruler a part belongs to. `part` names it in the error when there is none. */
export const useRuler = (part: string): RulerSliderContextValue => {
  const context = useContext(RulerSliderContext);
  if (!context) throw new Error(`${part} outside RulerSlider`);
  return context;
};

/** The value, and a way to set it, for your own parts inside a ruler: buttons, a summary. */
export const useRulerSlider = (): RulerSliderState => {
  const { root, set, text, value } = useRuler("useRulerSlider()");
  const state: RulerSliderState = {
    value,
    text: () => text(value()),
    isDisabled: () => root.isDisabled ?? false,
    set,
  };
  return state;
};
