import "../../../out/home-plan.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const homePlanVariants = tv({
  slots: {
    back: "home-plan__back",
    base: "home-plan",
    canvas: "home-plan__canvas",
    controls: "home-plan__controls",
    device: "home-plan__device",
    live: "home-plan__live",
    picture: "home-plan__picture",
    room: "home-plan__room",
    tag: "home-plan__tag",
    text: "home-plan__text",
    turn: "home-plan__turn",
    view: "home-plan__view",
  },
});

export type HomePlanVariants = VariantProps<typeof homePlanVariants>;
