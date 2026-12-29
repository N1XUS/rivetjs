import "../../../out/order-tracker.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const orderTrackerVariants = tv({
  slots: {
    base: "order-tracker",
    announcer: "order-tracker__announcer",
    axis: "order-tracker__axis",
    detail: "order-tracker__detail",
    face: "order-tracker__face",
    flap: "order-tracker__flap",
    goods: "order-tracker__goods",
    header: "order-tracker__header",
    label: "order-tracker__label",
    line: "order-tracker__line",
    marks: "order-tracker__marks",
    note: "order-tracker__note",
    notes: "order-tracker__notes",
    parcel: "order-tracker__parcel",
    rail: "order-tracker__rail",
    road: "order-tracker__road",
    stop: "order-tracker__stop",
    stops: "order-tracker__stops",
    text: "order-tracker__text",
    tick: "order-tracker__tick",
    tile: "order-tracker__tile",
    time: "order-tracker__time",
    title: "order-tracker__title",
    way: "order-tracker__way",
    window: "order-tracker__window",
  },
});

export type OrderTrackerVariants = VariantProps<typeof orderTrackerVariants>;
