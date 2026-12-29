import {
  sensorCurve,
  sensorIsOn,
  sensorLimit,
  sensorMarkHeight,
  sensorMarks,
} from "@rivetjs/cdk/sensor-tile";
import type { SensorCurve, SensorLimit } from "@rivetjs/cdk/sensor-tile";
import { computed } from "@rivetjs/reactivity";

import type { OwnProps } from "./root-props.ts";
import type { Timeline } from "./timeline.ts";

/** What a sensor said: a number, on or off, or nothing. */
export type Reading = number | boolean | undefined;

/** A finger is not exact: something counts as on this share of the time around it. */
const SLACK = 1 / 240;

/** What the sensor said, and when. Everything is tracked. */
export interface Readings {
  /** The line and its colors, for a sensor with a history. */
  curve: () => SensorCurve | undefined;
  /** Heights of the marks in pixels, for one that is on or off. */
  heights: () => number[];
  /** What it said at a share of the time. */
  valueAt: (share: number) => Reading;
  /** What it says now, at rest. */
  latest: () => Reading;
  /** The limit a value has crossed, if any. */
  limitOf: (value: Reading) => SensorLimit | undefined;
}

/** Reads the history or the events of a sensor. */
export function createReadings(props: OwnProps, { from, momentAt, now, span }: Timeline): Readings {
  const curve = computed((): SensorCurve | undefined => {
    const { history, comfort, limits, range } = props;
    return history ? sensorCurve({ history, comfort, limits, range, from: from(), to: now() }) : undefined;
  });
  return {
    curve,
    heights: computed(() => sensorMarks(props.events ?? [], from(), now()).map(sensorMarkHeight)),
    valueAt: (share) =>
      props.history ? curve()!.value(share) : sensorIsOn(props.events ?? [], momentAt(share), span() * SLACK),
    latest: () => props.value ?? (props.history ? curve()!.value(1) : sensorIsOn(props.events ?? [], now())),
    limitOf: (value) => (typeof value === "number" ? sensorLimit(value, props.limits) : undefined),
  } satisfies Readings;
}
