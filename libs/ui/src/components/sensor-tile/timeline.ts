import { DEV } from "#dev";
import { hourMarks, hourText, timeText } from "@rivetjs/cdk/day-axis";
import type { SensorPoint } from "@rivetjs/cdk/sensor-tile";
import { untrack } from "@rivetjs/reactivity";

import type { SensorGroup } from "./context.ts";
import type { OwnProps } from "./root-props.ts";

/** How far a tile goes back when nobody says: a day in milliseconds. */
export const DAY = 86_400_000;
const HOUR = 3_600_000;

/** An hour that is written under the plot. */
export interface HourLabel {
  /** The hour as the language writes it. */
  text: string;
  /** Its place, as a share of the time. */
  share: number;
}

/** The time a tile shows. Everything is tracked. */
export interface Timeline {
  /** The moment the tile ends at, in milliseconds since 1970. */
  now: () => number;
  /** The oldest moment of the tile, in milliseconds since 1970. */
  from: () => number;
  /** How far it goes back, in milliseconds. */
  span: () => number;
  /** The moment at a share of the time: 0 is the oldest, 1 is now. */
  momentAt: (share: number) => number;
  /** A moment as the clock of the home says it: "15:10". */
  timeOf: (at: number) => string;
  /** The hours that are written under the plot. */
  hours: () => HourLabel[];
}

/** Works out which time a tile shows: its own, or the one of its group. */
export function createTimeline(props: OwnProps, group: SensorGroup | null, locale: () => string): Timeline {
  /** The moment of the last point, when the history is a list. */
  const lastPoint = (): number | undefined => {
    const { history } = props;
    return Array.isArray(history) ? (history as readonly SensorPoint[]).at(-1)?.at : undefined;
  };
  /** The moment the tile ends at, if anybody says it. */
  const end = (): number | undefined => props.now ?? group?.now ?? lastPoint();
  /** The moment the tile ends at. */
  const now = (): number => end() ?? 0;
  /** How far it goes back, in milliseconds. */
  const span = (): number => props.span ?? group?.span ?? DAY;
  /** The oldest moment of the tile. */
  const from = (): number => now() - span();
  /** Where the home is, for its clock. */
  const zone = (): string => props.timeZone ?? group?.timeZone ?? "UTC";

  if (DEV && untrack(end) === undefined)
    console.warn("[rivet ui] SensorTile: `now` is missing, on the tile or its group. The tile ends in 1970.");

  return {
    now,
    from,
    span,
    momentAt: (share) => from() + span() * share,
    timeOf: (at) => timeText(at, locale(), zone()),
    hours() {
      const every = Math.max(1, Math.round(span() / 4 / HOUR));
      return (
        hourMarks(from(), now(), { every, timeZone: zone() })
          // The ones at the edges would be cut.
          .filter(({ share }) => share > 0.1 && share < 0.92)
          .map(({ at, share }) => ({ text: hourText(at, locale(), zone()), share }))
      );
    },
  } satisfies Timeline;
}
