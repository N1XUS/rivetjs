// Months that slide with a range in them, a band that runs and ends that glide: the on-demand side of `@rivetjs/cdk/range-calendar/motion`.
// Loaded as in `../calendar/calendar-motion.ts`.
import { monthMover } from "../calendar/month-mover.ts";

const { wake, move } = monthMover(() => import("@rivetjs/cdk/range-calendar/motion").then((module) => module.attachRangeCalendarMotion));

if (typeof document !== "undefined" && document.querySelector('[data-calendar-motion="range"]')) await wake();

/** `motion` of the cdk range calendar. */
export const moveRange = move;
