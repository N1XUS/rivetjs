import "../../../out/energy-flow.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const energyFlowVariants = tv({
  slots: {
    base: "energy-flow",
    curve: "energy-flow__curve",
    day: "energy-flow__day",
    dot: "energy-flow__dot",
    dots: "energy-flow__dots",
    future: "energy-flow__future",
    head: "energy-flow__head",
    hidden: "energy-flow__hidden",
    hour: "energy-flow__hour",
    hours: "energy-flow__hours",
    icon: "energy-flow__icon",
    input: "energy-flow__input",
    light: "energy-flow__light",
    name: "energy-flow__name",
    now: "energy-flow__now",
    picture: "energy-flow__picture",
    place: "energy-flow__place",
    rail: "energy-flow__rail",
    ribbon: "energy-flow__ribbon",
    store: "energy-flow__store",
    stream: "energy-flow__stream",
    streams: "energy-flow__streams",
    text: "energy-flow__text",
    time: "energy-flow__time",
    use: "energy-flow__use",
    value: "energy-flow__value",
  },
});

export type EnergyFlowVariants = VariantProps<typeof energyFlowVariants>;
