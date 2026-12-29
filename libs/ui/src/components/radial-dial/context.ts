import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { DialScale } from "./dial-scale.ts";

/** The dial now, and what can be done with it. */
export interface RadialDialState {
  /** The value it stands on, or the one the app holds. */
  value: () => number;
  /** The value as it is written: `formatValue`. */
  text: () => string;
  /** What the number counts, if the app says so. */
  unit: () => string | undefined;
  /** Whether a finger has it right now. */
  isHeld: () => boolean;
  /** Turns the dial there, to the nearest step inside `min` and `max`. Calls `onChange` and `onChangeEnd`. */
  set: (value: number) => void;
}

/** What a function in `Value` gets to draw the number. */
export interface RadialDialValueState extends RadialDialState {
  /** The digits as we draw them. */
  defaultChildren: () => Content;
}

/** What the root shares with its parts, more than an app gets. */
export interface RadialDialContextValue {
  /** The dial and what can be done with it, open to apps. */
  dial: RadialDialState;
  /** The scale and the value on it, for the number. */
  scale: DialScale;
}

export const RadialDialContext = createContext<RadialDialContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useDial = (part: string): RadialDialContextValue => {
  const context = useContext(RadialDialContext);
  if (!context) throw new Error(`${part} outside RadialDial`);
  return context;
};

/** The dial and what can be done with it, for a component of yours inside. */
export const useRadialDial = (): RadialDialState => useDial("useRadialDial").dial;
