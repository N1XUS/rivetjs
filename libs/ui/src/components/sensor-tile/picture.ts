import { untrack } from "@rivetjs/reactivity";

import type { AlarmState } from "./alarm-state.ts";
import type { FirstPicture } from "./context.ts";
import type { Readings } from "./readings.ts";
import type { OwnProps } from "./root-props.ts";
import type { Sayings } from "./sayings.ts";

/** What the picture of a tile is made from. */
interface PictureSource {
  /** What the sensor said, and when. */
  readings: Readings;
  /** What is wrong, and whether somebody answered. */
  alarm: AlarmState;
  /** What the tile says at each moment. */
  sayings: Sayings;
}

/** What a tile shows now, read in two ways. */
interface TilePicture {
  /** What the parts start with. Not tracked: from then on the cdk writes. */
  start: () => FirstPicture;
  /** Everything that has to be drawn again when it is another one. Tracked. */
  frame: () => unknown[];
}

/** Collects what the page shows of a tile. */
export function createPicture(props: OwnProps, source: PictureSource): TilePicture {
  const { alarm, readings, sayings } = source;
  return {
    start: () =>
      untrack(() => ({
        ...sayings.atRest(),
        isRaised: !!alarm.alarm(),
        isFlooded: alarm.isFlooded(),
        y: readings.curve()?.y(1),
      })),
    frame: () => [
      readings.curve(),
      props.history ? 0 : readings.heights(),
      JSON.stringify(sayings.atRest()),
      !!alarm.alarm(),
      alarm.isFlooded(),
    ],
  } satisfies TilePicture;
}
