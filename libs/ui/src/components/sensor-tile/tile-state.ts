import type { SensorWords } from "@rivetjs/cdk/sensor-tile";

import type { AlarmState } from "./alarm-state.ts";
import type { SensorTileState } from "./context.ts";
import type { Readings } from "./readings.ts";
import type { Sayings } from "./sayings.ts";
import type { Timeline } from "./timeline.ts";

/** What the open state of a tile is made from. */
interface TileStateSource {
  /** The place that is read as a share of the time, or `null` for now. */
  share: () => number | null;
  /** The time the tile shows. */
  timeline: Timeline;
  /** What the sensor said, and when. */
  readings: Readings;
  /** What is wrong, and whether somebody answered. */
  alarm: AlarmState;
  /** What the tile says at each moment. */
  sayings: Sayings;
}

/** The sensor at the moment that is shown, for apps. How we draw the tile is added by the root. */
export function createTileState(source: TileStateSource): Omit<SensorTileState, "defaultChildren"> {
  const { alarm, readings, sayings, share, timeline } = source;
  /** The words at the moment that is shown. */
  const view = (): SensorWords => {
    const at = share();
    return at === null ? sayings.atRest() : sayings.atShare(at);
  };
  return {
    value() {
      const at = share();
      return at === null ? readings.latest() : readings.valueAt(at);
    },
    text: () => view().value,
    note: () => view().note,
    level: () => view().level,
    at: () => timeline.momentAt(share() ?? 1),
    isReading: () => share() !== null,
    alarm: alarm.alarm,
    isAsked: alarm.isAsked,
    isUnanswered: alarm.isUnanswered,
    act: alarm.act,
  } satisfies Omit<SensorTileState, "defaultChildren">;
}
