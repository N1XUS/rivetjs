import { onDemand } from "../calendar/on-demand.ts";

/** The camera between days, months and years. */
export const camera = onDemand(() =>
  import("@rivetjs/cdk/calendar/view-motion").then((module) => module.attachCalendarViewMotion),
);

/** The way from a week to its month. */
export const opening = onDemand(() =>
  import("@rivetjs/cdk/calendar/opening").then((module) => module.attachCalendarOpening),
);

/** Whether the page came from the server with this part of a calendar that moves. */
const isInPage = (part: string): boolean => document.querySelector(`[data-calendar-motion] ${part}`) !== null;

if (typeof document !== "undefined") {
  await Promise.all([
    isInPage("[data-calendar-layer]") && camera.wake(),
    isInPage("[data-calendar-handle]") && opening.wake(),
  ]);
}
