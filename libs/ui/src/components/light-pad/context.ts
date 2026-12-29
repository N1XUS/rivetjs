import type { KelvinRange, LightKind, LightPreset, LightValue } from "@rivetjs/cdk/light-tone";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { LightPadLabels } from "./labels.ts";

/** What a component of yours inside `LightPad` can read and do. */
export interface LightPadState {
  /** Name of the lamp, as the root was given it. */
  label: () => string | undefined;
  /** The light the pad stands on: what was asked, else what is true. */
  light: () => LightValue;
  /** The kind of that light: white, color or gradient. */
  kind: () => LightKind;
  /** What the light is called: "Warm white", "2850 K", "Pale blue". */
  name: () => string;
  /** The kinds of light the lamp can show. */
  modes: () => readonly LightKind[];
  /** The ready lights of this kind the lamp can show. */
  presets: () => readonly LightPreset[];
  /** Whether a finger is on the field, when words have to change at once. */
  isHeld: () => boolean;
  /** Whether the lamp did not answer the last change. */
  isUnanswered: () => boolean;
  /** Whether people are kept from changing the light. */
  isDisabled: () => boolean;
  /** Sets another light as one step of a finger, and calls `onChange`. */
  put: (light: LightValue) => void;
  /** Says that this was the last step, and calls `onChangeEnd`. */
  end: () => void;
  /** Asks the lamp once more by calling `onRetry`. */
  retry: () => void;
}

/** The state for a function child of a part that has a drawing of ours. */
export interface LightPadPartState extends LightPadState {
  /** What we draw there, to put something beside it. */
  defaultChildren: () => Content;
}

/** What the root shares with its parts, more than an app gets. */
export interface LightPadContextValue {
  /** The light and what can be done with it, open to apps. */
  state: LightPadState;
  /** All words, those of the app in place of ours. */
  labels: () => LightPadLabels;
  /** The warmest and the coolest white of the lamp. */
  range: () => KelvinRange;
  /** Ready lights of every kind, also those the lamp cannot show. */
  allPresets: () => readonly LightPreset[];
  /** Tells the pad that a finger came to the field or left it. */
  hold: (isHeld: boolean) => void;
  /** Whether the app can ask once more, so that a button makes sense. */
  hasRetry: () => boolean;
  /** Goes to another kind of light, near the one that is on. */
  chooseKind: (kind: LightKind) => void;
  /** Sets a ready light and keeps the brightness as it is. */
  choosePreset: (preset: LightPreset) => void;
  /** Whether the app wrote the parts: then the root speaks to screen readers, not the title. */
  isOwnLayout: boolean;
}

export const LightPadContext = createContext<LightPadContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const usePadContext = (part: string): LightPadContextValue => {
  const context = useContext(LightPadContext);
  if (!context) throw new Error(`${part} outside LightPad`);
  return context;
};

/** The light and what can be done with it, for a component of yours inside `LightPad`. */
export const useLightPad = (): LightPadState => usePadContext("useLightPad").state;
