import { clockText, nextStep } from "@rivetjs/cdk/day-plan";
import type { DayStep } from "@rivetjs/cdk/day-plan";

import { readGiven } from "../../utils/given.ts";
import type { ClimateMode } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { ClimateDialLabels } from "./labels.ts";
import type { OwnProps } from "./root-props.ts";
import type { Temperature } from "./temperature.ts";

/** What the words of a thermostat depend on. All of it is tracked. */
interface WordSource {
  /** The temperatures that are written out. */
  temperature: Temperature;
  /** The language of the page, for the numbers. */
  locale: string;
  /** What it does through the day, empty without a plan. */
  plan: () => readonly DayStep[];
  /** The hour of the day, if it is known. */
  time: () => number | undefined;
  /** Whether the words are those of rest. */
  isTold: () => boolean;
}

/** Everything the thermostat says, in the words of the app or ours. */
export interface ClimateWords {
  /** Words of the app, and ours for the rest. */
  labels: () => ClimateDialLabels;
  /** A temperature as it is written: "21.5°". */
  degrees: (value: number) => string;
  /** The next change of the plan after now. */
  upcoming: () => DayStep | undefined;
  /** The first line between the buttons: "Warming up". */
  status: () => string;
  /** The second line between the buttons: "About 35 min". */
  hint: () => string;
  /** The line below the number: "Room 19.5°". */
  inside: () => string;
  /** Writes the number in the dial, when the app writes the degrees. */
  formatNumber: () => ((value: number) => string) | undefined;
}

/** Which label says what it does. */
const MODE_LABELS = { heat: "heating", cool: "cooling", hold: "holding" } as const satisfies Record<
  ClimateMode,
  keyof ClimateDialLabels
>;

/** Writes the lines of the thermostat. */
export function createWords(
  props: OwnProps,
  { temperature, locale, plan, time, isTold }: WordSource,
): ClimateWords {
  const { face, mode, room, wanted } = temperature;
  /** Words of the app, and ours for the rest. */
  const labels = (): ClimateDialLabels => ({ ...DEFAULT_LABELS, ...props.labels });
  /** Writes a temperature with at least so many decimals. */
  const degrees = (value: number, decimals = 0): string =>
    props.formatDegrees?.(value) ??
    `${value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: 1 })}°`;
  /** The next change of the plan after now. */
  const upcoming = (): DayStep | undefined => nextStep(plan(), time() ?? 0);
  /** The next change, as long as the words are those of rest. */
  const told = (): DayStep | undefined => (isTold() ? upcoming() : undefined);

  return {
    labels,
    degrees: (value) => degrees(value),
    upcoming,
    status() {
      const words = labels();
      if (face() === "unanswered") return words.unanswered;
      const next = told();
      if (next) return words.until(degrees(wanted()), (props.formatHour ?? clockText)(next.at));
      return words[MODE_LABELS[mode()]];
    },
    hint() {
      const words = labels();
      const next = told();
      if (next) return words.then(degrees(next.value), next.name ?? "");
      if (mode() === "hold") return words.hint;
      const left = readGiven(props.minutesLeft);
      return left === undefined ? words.goal(degrees(wanted())) : words.left(left);
    },
    inside() {
      if (props.room === undefined) return "";
      return isTold() ? labels().holding : labels().room(degrees(room(), 1));
    },
    formatNumber() {
      if (!props.formatDegrees) return undefined;
      return (value) => props.formatDegrees!(value).replace(/[^\p{Nd}]+$/u, "");
    },
  } satisfies ClimateWords;
}
