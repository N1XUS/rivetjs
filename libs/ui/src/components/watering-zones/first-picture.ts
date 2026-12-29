import { homeMapShape } from "@rivetjs/cdk/home-plan";
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import {
  knobPlaces,
  pressureAt,
  pressureLine,
  pressurePath,
  pressurePlace,
  wateringDot,
  wateringMarks,
} from "@rivetjs/cdk/watering";
import type { WateringPicture, WateringPump } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";

import type { Evening, EveningProps } from "./evening.ts";

/** What the page shows before any code runs. From here on the cdk writes. */
export interface FirstPicture {
  /** When each zone gets water, and when the pump rests. */
  pieces: WateringPicture["pieces"];
  /** How long the axis is, in minutes. */
  span: number;
  /** Where now is on the axis, 0 to 1. */
  now: number;
  /** Up to where everything went well, 0 to 1. */
  until: number;
  /** The times under the axis: where they stand and what they say. */
  marks: readonly {
    /** Place on the axis, in percent. */
    x: string;
    /** The time of day there. */
    text: string;
  }[];
  /** The time of day now. */
  clock: string;
  /** Whether it has begun already. */
  isLive: boolean;
  /** Width of the map, divided by its height. */
  aspect: number;
}

/** The line of pressure as the page shows it first. */
export interface FirstPump {
  /** The line itself, as a path of an SVG. */
  path: string;
  /** Height of the line at which the pump goes on, in percent. */
  high: number;
  /** Height of the line at which the pump stops, in percent. */
  low: number;
  /** Where the handles of both lines stand. */
  knobs: ReturnType<typeof knobPlaces>;
  /** Where the dot of the pressure now is, as a `transform`. */
  dot: string;
}

/** What the first picture is drawn from. */
interface FirstPictureParts {
  /** The plan and what has happened. */
  evening: Evening;
  /** The home with its garden, if there is a map. */
  home: HomePlanShape | undefined;
  /** Writes a minute as the time of day. */
  clock: (minute: number) => string;
}

/** Writes a share of the axis as a percentage. */
export const percent = (share: number): string => `${+(share * 100).toFixed(3)}%`;

/** Reads the first picture of axis and map. It is read once and never again. */
export const firstPicture = ({ evening, home, clock }: FirstPictureParts): FirstPicture =>
  untrack(() => {
    const { pieces, span } = evening.picture();
    const progress = evening.progress();
    const at = progress?.at ?? 0;
    const now = Math.min(1, at / span);
    return {
      pieces,
      span,
      now,
      until: progress?.state === "failed" ? Math.min(1, progress.since / span) : now,
      marks: wateringMarks(span).map((minute) => ({ x: percent(minute / span), text: clock(minute) })),
      clock: clock(at),
      isLive: progress !== undefined,
      aspect: home ? homeMapShape(home, ["garden"]) : 1,
    };
  });

/** Between two times, as a share of the axis, and room for one in em: where they would touch, every other one goes. */
export const timeRoom = (span: number, clock: (minute: number) => string): Record<string, number> => {
  const [, next = span] = wateringMarks(span);
  return {
    "--watering-zones-gap": +(next / span).toFixed(3),
    "--watering-zones-room": +(clock(next).length * 0.93 + 0.5).toFixed(2),
  };
};

/** Reads the first picture of the pressure. There is none without a pump. */
export const firstPump = (evening: Evening, settings: EveningProps["settings"]): FirstPump | undefined =>
  settings.pump && drawPump(evening, settings.pump);

/** Draws the pressure of the evening, with the dot at now. */
const drawPump = (evening: Evening, pump: WateringPump): FirstPump => {
  const { plan, span } = evening.picture();
  const progress = evening.progress();
  const at = progress?.at ?? 0;
  const pressure = progress?.pressures?.at(-1)?.[1] ?? pressureAt(plan, at, pump);
  return {
    path: pressurePath(pressureLine(plan, span, pump), pump),
    high: pressurePlace(pump.goAt, pump),
    low: pressurePlace(pump.stopAt, pump),
    knobs: knobPlaces(pump),
    dot: wateringDot(Math.min(1, at / span), pressurePlace(pressure, pump)),
  };
};
