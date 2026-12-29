import type { DayStep } from "@rivetjs/cdk/day-plan";

import type { Given } from "../../utils/given.ts";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { ClimateDialState } from "./context.ts";
import type { ClimateDialLabels } from "./labels.ts";

/** What an app passes to `ClimateDial`: the temperatures, the plan and what to do on a change. */
export interface ClimateDialRootProps extends Omit<ElementProps<"div">, "onChange"> {
  /** What it is for: "Living room temperature". */
  label: string;
  /** The temperature that is set. An accessor or a two-way Signal. */
  value?: Given<number>;
  /** The temperature to start with when nobody holds it. @default 21 */
  defaultValue?: number;
  /** What was asked and is not set yet. */
  asked?: number | (() => number | undefined);
  /** The thermostat did not answer. `value` is still what is set. */
  isUnanswered?: boolean | (() => boolean);
  /** Called with every step the pointer passes. */
  onChange?: (value: number) => void;
  /** Called when the dial has stopped, or a button was pressed. */
  onChangeEnd?: (value: number) => void;
  /** Called when "Try again" was pressed. Without it there is no such button. */
  onRetry?: () => void;
  /** The temperature of the room. Without it nothing is heated or cooled here. */
  room?: number | (() => number);
  /** Minutes until the room is there. By default the words say where it goes. */
  minutesLeft?: number | (() => number | undefined);
  /** What it does through the day. With it the ring shows the day when nobody touches it. */
  plan?: readonly DayStep[];
  /** The hour of the day, 17.5. By default the clock of the device, once the page is seen. */
  time?: number | (() => number);
  /** The lowest temperature that can be asked for. @default 10 */
  min?: number;
  /** The highest temperature that can be asked for. @default 30 */
  max?: number;
  /** Degrees from one stop of the dial to the next. @default 0.5 */
  step?: number;
  /** Warm light rises while it heats, cool light sinks while it cools, a quiet green when it is right. @default true */
  hasVeil?: boolean;
  /** A temperature in words and in the middle of the dial, there without the sign at its end. @default "21.5°" */
  formatDegrees?: (value: number) => string;
  /** An hour of the day, 0 to 24, in the words and on the ring. @default "17:30" in the words, "18" on the ring */
  formatHour?: (hour: number) => string;
  /** Words in another language, only those you want to change. */
  labels?: Partial<ClimateDialLabels>;
  /** Nothing can be changed, by the parts of yours neither. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand. */
  isSilent?: boolean;
  /** The parts, in your order, with anything of yours between them. @default Light, Dial and Stepper */
  children?: PartChildren<ClimateDialState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "asked",
  "children",
  "class",
  "defaultValue",
  "formatDegrees",
  "formatHour",
  "hasVeil",
  "isDisabled",
  "isSilent",
  "isUnanswered",
  "label",
  "labels",
  "max",
  "min",
  "minutesLeft",
  "onChange",
  "onChangeEnd",
  "onFocusIn",
  "onFocusOut",
  "onRetry",
  "plan",
  "ref",
  "room",
  "step",
  "time",
  "value",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<ClimateDialRootProps, (typeof OWN_PROPS)[number]>;
