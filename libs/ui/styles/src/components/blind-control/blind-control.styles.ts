import "../../../out/blind-control.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const blindControlVariants = tv({
  slots: {
    base: "blind-control",
    cords: "blind-control__cords",
    floor: "blind-control__floor",
    grip: "blind-control__grip",
    input: "blind-control__input",
    light: "blind-control__light",
    line: "blind-control__line",
    live: "blind-control__live",
    pull: "blind-control__pull",
    rail: "blind-control__rail",
    retry: "blind-control__retry",
    scene: "blind-control__scene",
    slat: "blind-control__slat",
    slats: "blind-control__slats",
    status: "blind-control__status",
    stop: "blind-control__stop",
    stops: "blind-control__stops",
    view: "blind-control__view",
    window: "blind-control__window",
  },
});

export type BlindControlVariants = VariantProps<typeof blindControlVariants>;
