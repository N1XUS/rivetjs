import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { useClimate } from "./context.ts";
import { DAY_MARKS } from "./day-marks.ts";

const SLOTS = climateDialVariants();

/** The hours that are written on the ring, and where. */
const HOURS = [
  { at: 24, place: "bottom" },
  { at: 6, place: "left" },
  { at: 12, place: "top" },
  { at: 18, place: "right" },
];

/** The ring at rest: a mark for each half hour, midnight at the bottom. */
export const ClimateDialDay = (): JSX.Element => {
  const { day, props } = useClimate("ClimateDial.Dial");
  return (
    <div aria-hidden="true" class={SLOTS.day()} data-slot="climate-dial-day">
      {DAY_MARKS.map((index) => (
        <i
          class={SLOTS.hour()}
          data-now={day.isNow(index) ? "true" : undefined}
          data-past={day.isPast(index) ? "true" : undefined}
          style={{ "--angle": `${index * 7.5 - 150}deg`, ...day.style(index) }}
        />
      ))}
      {HOURS.map(({ at, place }) => (
        <span class={SLOTS.time()} data-place={place}>
          {props.formatHour?.(at) ?? String(at)}
        </span>
      ))}
    </div>
  );
};
