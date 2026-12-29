import "../../../out/home-plan.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const homePlanVariants = tv({
  slots: {
    area: "home-plan__floor",
    back: "home-plan__back",
    base: "home-plan",
    canvas: "home-plan__canvas",
    controls: "home-plan__controls",
    device: "home-plan__device",
    dot: "home-plan__dot",
    floorTag: "home-plan__floor-tag",
    live: "home-plan__live",
    mark: "home-plan__mark",
    marker: "home-plan__marker",
    name: "home-plan__name",
    note: "home-plan__note",
    overlay: "home-plan__overlay",
    pick: "home-plan__floor-button",
    picker: "home-plan__floors",
    picture: "home-plan__picture",
    pin: "home-plan__pin",
    rail: "home-plan__rail",
    room: "home-plan__room",
    stairs: "home-plan__stairs",
    tag: "home-plan__tag",
    text: "home-plan__text",
    thing: "home-plan__thing",
    title: "home-plan__title",
    turn: "home-plan__turn",
    view: "home-plan__view",
    whole: "home-plan__whole",
    zoom: "home-plan__zoom",
    zoomButton: "home-plan__zoom-button",
    zoomValue: "home-plan__zoom-value",
  },
});

export type HomePlanVariants = VariantProps<typeof homePlanVariants>;
