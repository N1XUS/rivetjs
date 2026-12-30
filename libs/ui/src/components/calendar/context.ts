// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { calendarVariants } from "../../../styles/src/components/calendar/index.ts";

/** The functions that give the class of each part. */
type CalendarSlots = ReturnType<typeof calendarVariants>;

let slots: CalendarSlots | undefined;

/** The classes of all parts, made when the first calendar needs them. */
export const calendarSlots = (): CalendarSlots => (slots ??= calendarVariants());
