import type { DayStep } from "@rivetjs/cdk/day-plan";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { DayMarks } from "./day-marks.ts";
import type { ClimateDialLabels } from "./labels.ts";
import type { LightState } from "./light-state.ts";
import type { RingHand } from "./ring-hand.ts";
import type { ClimateDialRootProps } from "./root-props.ts";

/** What it does: the room is colder than asked, warmer, or right. */
export type ClimateMode = "heat" | "cool" | "hold";

/** The thermostat now, and what can be done with it. */
export interface ClimateDialState {
  /** What is asked for: `asked`, or `value`. */
  wanted: () => number;
  /** The temperature of the room, when it is known. */
  room: () => number | undefined;
  /** Whether it heats, cools or holds right now. */
  mode: () => ClimateMode;
  /** Minutes until the room is there, if the app knows. */
  minutesLeft: () => number | undefined;
  /** What the plan does next, once the time is known. */
  nextStep: () => DayStep | undefined;
  /** The ring is the day: nobody touches it, and the room is right. */
  isResting: () => boolean;
  /** What was asked and is not set yet. */
  asked: () => number | undefined;
  /** Whether the thermostat did not answer the last time. */
  isUnanswered: () => boolean;
  /** The first line between the buttons: "Warming up". */
  status: () => string;
  /** The second line between the buttons: "About 35 min". */
  hint: () => string;
  /** A temperature as it is written here: "21.5°". */
  format: (value: number) => string;
  /** Asks for a temperature, inside `min` and `max`. */
  set: (value: number) => void;
  /** So many steps warmer, or, below zero, cooler. */
  step: (by: number) => void;
  /** Asks again after there was no answer. */
  retry: () => void;
}

/** What a function in `StatusIcon` gets to draw another sign. */
export interface ClimateDialIconState {
  /** Whether it heats, cools or holds right now. */
  mode: () => ClimateMode;
  /** The sign as we draw it, to put something around it. */
  defaultChildren: () => Content;
}

/** The temperatures that can be asked for. */
interface ClimateRange {
  /** The lowest temperature the dial goes to. */
  min: number;
  /** The highest temperature the dial goes to. */
  max: number;
  /** Degrees from one stop to the next. */
  step: number;
}

/** What the root shares with its parts, more than an app gets. */
export interface ClimateDialContextValue {
  /** The thermostat and what can be done with it, open to apps. */
  climate: ClimateDialState;
  /** The props of the root that parts read as they are. */
  props: Pick<ClimateDialRootProps, "formatHour" | "isDisabled" | "isSilent" | "label" | "onRetry">;
  /** Words of the app, and ours for the rest. */
  labels: () => ClimateDialLabels;
  /** The limits and the step, for the dial and the buttons. */
  range: () => ClimateRange;
  /** Whether the words between the buttons are those of rest. */
  isTold: () => boolean;
  /** The words in the middle of the ring. */
  inside: () => string;
  /** Writes the number in the dial, when the app writes the degrees. */
  formatNumber: () => ((value: number) => string) | undefined;
  /** The marks of the day on the ring at rest. */
  day: DayMarks;
  /** Angles of the handle, the room and the hour, as CSS variables. */
  turns: () => Record<string, string>;
  /** How strong the light is, and how fast it moves. */
  light: LightState;
  /** Takes over a step of the dial or of a button. */
  change: (value: number) => void;
  /** Called after `change`, once the hand has let go. */
  finish: (value: number) => void;
  /** Hears the hand on the ring before the dial does. */
  hand: RingHand;
  /** Whether an app arranges the parts: the spoken line then stands in the root. */
  hasOwnLayout: () => boolean;
}

export const ClimateDialContext = createContext<ClimateDialContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useClimate = (part: string): ClimateDialContextValue => {
  const context = useContext(ClimateDialContext);
  if (!context) throw new Error(`${part} outside ClimateDial`);
  return context;
};

/** The thermostat and what can be done with it, for a component of yours inside. */
export const useClimateDial = (): ClimateDialState => useClimate("useClimateDial").climate;
