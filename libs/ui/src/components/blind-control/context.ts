import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { BlindControlLabels } from "./labels.ts";

/** The blind now, and what can be done with it. */
export interface BlindControlState {
  /** How far it is open, 0 to 1. What is true. */
  value: () => number;
  /** Where it goes: what was asked, or `value`. */
  wanted: () => number;
  /** How far the slats are shut, 0 to 1. */
  tilt: () => number;
  /** The line below the window: "40% open", "Going up". */
  text: () => string;
  /** Where it was asked to go and is not yet. */
  asked: () => number | undefined;
  /** Whether the motor did not answer the last time. */
  isUnanswered: () => boolean;
  /** Whether somebody pulls it right now. */
  isHeld: () => boolean;
  /** As if the rail was pulled there. */
  set: (value: number) => void;
  /** As if the slats were turned there. */
  setTilt: (tilt: number) => void;
  /** Asks again, as the button "Try again" does. */
  retry: () => void;
}

/** One button below the window, for a function as its children. */
export interface BlindControlStopState {
  /** Where it sends the blind, 0 to 1. */
  value: () => number;
  /** The blind is there, or on its way. */
  isSelected: () => boolean;
  /** Sends the blind there, as a press does. */
  choose: () => void;
  /** Its name: from `stops`, or "30% open". */
  defaultChildren: () => Content;
}

/** One of `stops`: a button and where it sends the blind. */
export interface BlindStop {
  /** What stands on the button. */
  name: string;
  /** Where it sends the blind: 0 closed, 1 open. */
  value: number;
}

/** What the root shares with its parts, more than an app gets. */
export interface BlindControlContextValue {
  /** The blind and what can be done with it, open to apps. */
  blind: BlindControlState;
  /** Words of the app, and ours for the rest. */
  labels: () => BlindControlLabels;
  /** Name of the blind, for a screen reader. */
  label: () => string;
  /** A place in words: "40% open". */
  place: (value: number) => string;
  /** A share as a number of the language: "40%". */
  percent: (value: number) => string;
  /** Whether nothing of it can be used. */
  isDisabled: () => boolean;
  /** Address of the picture behind the blind. */
  view: () => string | undefined;
  /** Whether the app listens to "Try again". */
  canRetry: () => boolean;
  /** The buttons below the window: those of the app, or ours. */
  stops: () => readonly BlindStop[];
  /** The level a scene is drawn with. From then on it is written by script. */
  firstOpen: () => number;
  /** The tilt a scene is drawn with. From then on it is written by script. */
  firstTilt: () => number;
  /** Tells the root which element has the numbers for the stylesheet. */
  sceneRef: unknown;
  /** Tells the root which element is the window. */
  paneRef: unknown;
  /** Takes a press on the window. */
  press: (event: PointerEvent) => void;
  /** Takes a key on the input of the level. */
  key: (event: KeyboardEvent) => void;
  /** The line for screen readers: only that the motor did not answer. */
  announcement: () => string;
  /** Whether the app wrote the parts: then the root speaks that line, not the status. */
  hasOwnLayout: () => boolean;
}

export const BlindControlContext = createContext<BlindControlContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useBlind = (part: string): BlindControlContextValue => {
  const context = useContext(BlindControlContext);
  if (!context) throw new Error(`${part} outside BlindControl`);
  return context;
};

/** The blind and what can be done with it, for a component of yours inside. */
export const useBlindControl = (): BlindControlState => useBlind("useBlindControl").blind;
