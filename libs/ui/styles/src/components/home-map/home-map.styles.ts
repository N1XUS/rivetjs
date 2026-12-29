// The map of `WateringZones` and `RoverMap`. No component of its own.
import "../../../out/home-map.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const homeMapVariants = tv({
  slots: {
    base: "home-map",
    body: "home-map__body",
    canvas: "home-map__canvas",
    top: "home-map__top",
    cap: "home-map__cap",
    floor: "home-map__floor",
    glass: "home-map__glass",
    marker: "home-map__marker",
    part: "home-map__part",
    partName: "home-map__part-name",
    picture: "home-map__picture",
    side: "home-map__side",
    wall: "home-map__wall",
  },
});

export type HomeMapVariants = VariantProps<typeof homeMapVariants>;
