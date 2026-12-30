// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { rangeCalendarVariants } from "../../../styles/src/components/range-calendar/index.ts";

/** The functions that give the class of each part. */
type RangeCalendarSlots = ReturnType<typeof rangeCalendarVariants>;

let slots: RangeCalendarSlots | undefined;

/** The classes of all parts, made when the first calendar needs them. */
export const rangeCalendarSlots = (): RangeCalendarSlots => (slots ??= rangeCalendarVariants());
