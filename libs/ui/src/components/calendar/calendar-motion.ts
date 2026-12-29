import { monthMover } from "./month-mover.ts";

const { wake, move } = monthMover(() =>
  import("@rivetjs/cdk/calendar/motion").then((module) => module.attachCalendarMotion),
);

if (typeof document !== "undefined" && document.querySelector('[data-calendar-motion=""]')) await wake();

/** `motion` of the cdk calendar: months that slide and a day mark that glides, loaded at the first input. */
export const moveMonths = move;
