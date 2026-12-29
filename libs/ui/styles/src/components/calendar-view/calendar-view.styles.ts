import "../../../out/calendar-view.css";
import type { VariantProps } from "tailwind-variants";

import { tv } from "../../utils/tv.ts";

export const calendarViewVariants = tv({
  slots: {
    expandTrigger: "calendar-view__expand-trigger",
    grid: "calendar-view__grid",
    handle: "calendar-view__handle",
    indicator: "calendar-view__indicator",
    tile: "calendar-view__tile",
    tiles: "calendar-view__tiles",
    title: "calendar-view__title",
    trigger: "calendar-view__trigger",
  },
});

export type CalendarViewVariants = VariantProps<typeof calendarViewVariants>;
