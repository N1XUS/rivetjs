import { attachSensorTile, createSensorTime } from "@rivetjs/cdk/sensor-tile";
import type { SensorTileController } from "@rivetjs/cdk/sensor-tile";
import { untrack } from "@rivetjs/reactivity";

import type { AlarmState } from "./alarm-state.ts";
import type { SensorGroup } from "./context.ts";
import type { Readings } from "./readings.ts";
import type { OwnProps } from "./root-props.ts";
import type { Sayings } from "./sayings.ts";
import type { Timeline } from "./timeline.ts";

/** What the behaviour of a tile needs from its root. */
interface BehaviorSource {
  /** The element of the tile, once it is on the page. */
  root: () => HTMLElement | undefined;
  /** The props of the root, read at the moment they are needed. */
  props: OwnProps;
  /** The group around the tile, which is read as one. */
  group: SensorGroup | null;
  /** The time the tile shows. */
  timeline: Timeline;
  /** What the sensor said, and when. */
  readings: Readings;
  /** What is wrong, and whether somebody answered. */
  alarm: AlarmState;
  /** What the tile says at each moment. */
  sayings: Sayings;
  /** Hears which moment is shown, `null` for now. Only words of the app need it. */
  onRead?: (share: number | null) => void;
}

/** The cdk on a tile, attached with the first touch or change. */
export interface TileBehavior {
  /** Gives the controller, and attaches it the first time. */
  attach: () => SensorTileController | undefined;
  /** Gives the controller of a tile that somebody has used already. */
  current: () => SensorTileController | undefined;
  /** Lets go of the tile, if it was ever attached. */
  destroy: () => void;
}

/** Joins the tile on the page with its props. Everything is read late, so a live prop counts at once. */
export function createTileBehavior(source: BehaviorSource): TileBehavior {
  const { alarm, group, onRead, props, readings, sayings, timeline } = source;
  const ownTime = group ? undefined : createSensorTime();
  let tile: SensorTileController | undefined;

  /** Puts the behaviour on an element. */
  const attachTo = (element: HTMLElement): SensorTileController =>
    attachSensorTile(element, {
      time: (group?.time ?? ownTime)!,
      y: props.history ? (share) => untrack(() => readings.curve()?.y(share)) : undefined,
      get marks() {
        return props.history ? undefined : untrack(readings.heights);
      },
      get isRaised() {
        return untrack(() => !!alarm.alarm());
      },
      get isFlooded() {
        return untrack(alarm.isFlooded);
      },
      words: (share) => untrack(() => sayings.atShare(share)),
      rest: () => untrack(sayings.atRest),
      onView: onRead && (({ share }) => onRead(share)),
      onScrub: (share) => untrack(() => props.onScrub?.(share === null ? null : timeline.momentAt(share))),
    });

  return {
    attach: () =>
      untrack(() => {
        const element = source.root();
        return element ? (tile ??= attachTo(element)) : undefined;
      }),
    current: () => tile,
    destroy() {
      tile?.destroy();
      ownTime?.destroy();
    },
  } satisfies TileBehavior;
}
