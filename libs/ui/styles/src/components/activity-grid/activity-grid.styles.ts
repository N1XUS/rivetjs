import "../../../out/activity-grid.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const activityGridVariants = tv({
  slots: {
    base: "activity-grid",
    day: "activity-grid__day",
    grid: "activity-grid__grid",
    legend: "activity-grid__legend",
    month: "activity-grid__month",
    months: "activity-grid__months",
    row: "activity-grid__row",
    scale: "activity-grid__scale",
    scroller: "activity-grid__scroller",
    swatches: "activity-grid__swatches",
    tooltip: "activity-grid__tooltip",
    weekday: "activity-grid__weekday",
  },
});

export type ActivityGridVariants = VariantProps<typeof activityGridVariants>;
