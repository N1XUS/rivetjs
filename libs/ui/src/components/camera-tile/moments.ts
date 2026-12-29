import { cameraMarks, cameraMotion } from "@rivetjs/cdk/camera-tile";
import type { CameraEvent } from "@rivetjs/cdk/camera-tile";
import { clockText, HOUR, timeText } from "@rivetjs/cdk/day-axis";
import { computed } from "@rivetjs/reactivity";

import { DEFAULT_LABELS } from "./labels.ts";
import type { CameraTileLabels } from "./labels.ts";
import type { CameraTileRootProps } from "./types.ts";

const NO_EVENTS: readonly CameraEvent[] = [];

/** Looks up a text: the one of the app, or ours. */
export type LabelOf = <K extends keyof CameraTileLabels>(key: K) => CameraTileLabels[K];

/** Creates the function that finds a text in the labels of the app, or in ours. */
export const createLabelOf =
  (props: Pick<CameraTileRootProps, "labels">): LabelOf =>
  (key) =>
    props.labels?.[key] ?? DEFAULT_LABELS[key];

/** The day behind the camera: its length, what happened, and its times in words. */
export interface Moments {
  /** How far the track goes back, in milliseconds. */
  span: () => number;
  /** What happened, empty when the app says nothing. */
  events: () => readonly CameraEvent[];
  /** The marks of the track, ready to draw. */
  marks: () => ReturnType<typeof cameraMarks>;
  /** Writes a time of day, where the camera is. */
  timeOf: (at: number | undefined) => string | undefined;
  /** Names a moment, with the day when it was not today. */
  nameOf: (at: number) => string;
}

/** Creates the day of a camera from the props of its tile. */
export function createMoments(
  props: Pick<CameraTileRootProps, "events" | "locale" | "motion" | "now" | "span" | "timeZone">,
  nearestLocale: string,
): Moments {
  /** The language for times: the prop, or the one around the tile. */
  const locale = (): string => props.locale ?? nearestLocale;
  /** The time zone in which the camera stands. */
  const zone = (): string => props.timeZone ?? "UTC";
  /** How far the track goes back, in milliseconds. */
  const span = (): number => props.span ?? 24 * HOUR;
  /** What happened, or an empty list without the prop. */
  const events = (): readonly CameraEvent[] => props.events ?? NO_EVENTS;
  const moments: Moments = {
    span,
    events,
    marks: computed(() => cameraMarks(cameraMotion(props.motion, events(), props.now - span(), props.now))),
    timeOf: (at) => (at === undefined ? undefined : timeText(at, locale(), zone())),
    nameOf: (at) => clockText(at, props.now, locale(), zone()),
  };
  return moments;
}
