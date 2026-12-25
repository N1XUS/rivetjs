// `attachRangeCalendarMotion`: the months of `@rivetjs/cdk/calendar/motion` with a range in them, whose band and ends move (`range-band.ts`).
// Spec: docs/design/specs/2026-12-24-calendars-design.md.
import { attachCalendarMotion, type CalendarMotion, type CalendarMotionOptions } from "../calendar/motion.ts";
import type { AnyCalendarState } from "../state/calendar.ts";
import { rangeBand } from "./range-band.ts";

export type { AttachCalendarMotion, CalendarMotion, CalendarMotionOptions, MovingGrid } from "../calendar/motion.ts";

export const attachRangeCalendarMotion = (state: AnyCalendarState, options?: CalendarMotionOptions): CalendarMotion =>
  attachCalendarMotion(state, options, rangeBand(state));
