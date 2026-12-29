import "../../../out/scrub-chart.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const scrubChartVariants = tv({
  defaultVariants: {
    color: "accent",
  },
  slots: {
    area: "scrub-chart__area",
    base: "scrub-chart",
    change: "scrub-chart__change",
    copy: "scrub-chart__copy",
    details: "scrub-chart__details",
    dot: "scrub-chart__dot",
    end: "scrub-chart__dot scrub-chart__dot--end",
    input: "scrub-chart__input",
    label: "scrub-chart__label",
    line: "scrub-chart__line",
    mark: "scrub-chart__mark",
    pin: "scrub-chart__pin",
    plot: "scrub-chart__plot",
    point: "scrub-chart__point",
    range: "scrub-chart__range",
    readout: "scrub-chart__readout",
    rider: "scrub-chart__mark scrub-chart__mark--tip",
    stroke: "scrub-chart__stroke",
    tip: "scrub-chart__tip",
    value: "scrub-chart__value",
    window: "scrub-chart__window",
  },
  variants: {
    color: {
      accent: {
        base: "scrub-chart--accent",
      },
      danger: {
        base: "scrub-chart--danger",
      },
      default: {
        base: "scrub-chart--default",
      },
      success: {
        base: "scrub-chart--success",
      },
    },
  },
});

export type ScrubChartVariants = VariantProps<typeof scrubChartVariants>;
