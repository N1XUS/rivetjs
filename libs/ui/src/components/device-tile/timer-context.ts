import { createContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** One time of the timer, for a function as its children. */
export interface DeviceTileTimerOptionState {
  /** The time it stands for. */
  minutes: () => number;
  /** The time in words: "15 min". */
  text: () => string;
  /** Whether this time is chosen now. */
  isChosen: () => boolean;
  /** Chooses it, or takes the choice back, as a press does. */
  choose: () => void;
  /** Its text, to put something beside it. */
  defaultChildren: () => Content;
}

/** What the timer shares with the buttons of its times. */
export interface DeviceTileTimerContextValue {
  /** A time in words, those of the app or ours. */
  text: (minutes: number) => string;
  /** The chosen time, `null` for none. */
  value: () => number | null;
  /** Whether no time can be chosen. */
  isDisabled: () => boolean;
  /** Chooses a time, or takes it back when it is the chosen one. */
  choose: (minutes: number) => void;
}

export const DeviceTileTimerContext = createContext<DeviceTileTimerContextValue | null>(null);
