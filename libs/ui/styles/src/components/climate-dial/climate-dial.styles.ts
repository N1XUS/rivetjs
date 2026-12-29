import "../../../out/climate-dial.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const climateDialVariants = tv({
  slots: {
    base: "climate-dial",
    below: "climate-dial__below",
    button: "climate-dial__button",
    day: "climate-dial__day",
    dial: "climate-dial__dial",
    dot: "climate-dial__dot",
    hour: "climate-dial__hour",
    icons: "climate-dial__icons",
    inside: "climate-dial__inside",
    live: "climate-dial__live",
    retry: "climate-dial__retry",
    ring: "climate-dial__ring",
    rise: "climate-dial__rise",
    row: "climate-dial__row",
    sink: "climate-dial__sink",
    stage: "climate-dial__stage",
    status: "climate-dial__status",
    stepper: "climate-dial__stepper",
    text: "climate-dial__text",
    time: "climate-dial__time",
  },
});

export type ClimateDialVariants = VariantProps<typeof climateDialVariants>;
