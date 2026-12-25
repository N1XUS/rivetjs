// Months that slide and a day mark that glides: the on-demand side of `@rivetjs/cdk/calendar/motion`. A calendar says in its markup that it
// moves (`data-calendar-motion`). When the module is loaded: `month-mover.ts`.
import { monthMover } from "./month-mover.ts";

const { wake, move } = monthMover(() => import("@rivetjs/cdk/calendar/motion").then((module) => module.attachCalendarMotion));

if (typeof document !== "undefined" && document.querySelector('[data-calendar-motion=""]')) await wake();

/** `motion` of the cdk calendar. */
export const moveMonths = move;
