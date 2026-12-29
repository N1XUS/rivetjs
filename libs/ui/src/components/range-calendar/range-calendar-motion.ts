import { monthMover } from "../calendar/month-mover.ts";

const { wake, move } = monthMover(() =>
  import("@rivetjs/cdk/range-calendar/motion").then((module) => module.attachRangeCalendarMotion),
);

if (typeof document !== "undefined" && document.querySelector('[data-calendar-motion="range"]')) await wake();

/** `motion` of the cdk range calendar: months that slide with the band of the range, loaded at the first input. */
export const moveRange = move;
