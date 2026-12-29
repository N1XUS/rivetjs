// Rivet: loaded before this component's stylesheet: rules here override it at equal specificity (TWEAKS.md TW-121).
import "../../../out/segment.css";
import "../../../out/delivery-picker.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const deliveryPickerVariants = tv({
  slots: {
    base: "delivery-picker",
    chosen: "delivery-picker__chosen",
    circle: "delivery-picker__circle",
    column: "delivery-picker__column",
    cost: "delivery-picker__cost",
    date: "delivery-picker__date",
    day: "delivery-picker__day",
    days: "delivery-picker__days",
    detail: "delivery-picker__detail",
    goal: "delivery-picker__goal",
    goalBar: "delivery-picker__goal-bar",
    goalText: "delivery-picker__goal-text",
    goalTrack: "delivery-picker__goal-track",
    lit: "delivery-picker__lit",
    litDates: "delivery-picker__lit-dates",
    litWay: "delivery-picker__lit-way",
    mark: "delivery-picker__mark",
    name: "delivery-picker__name",
    oldColumn: "delivery-picker__old-column",
    option: "delivery-picker__option",
    options: "delivery-picker__options",
    price: "delivery-picker__price",
    radio: "delivery-picker__radio",
    segment: "delivery-picker__segment",
    status: "delivery-picker__status",
    summary: "delivery-picker__summary",
    track: "delivery-picker__track",
    way: "delivery-picker__way",
    ways: "delivery-picker__ways",
    weekday: "delivery-picker__weekday",
    well: "delivery-picker__well",
  },
});

export type DeliveryPickerVariants = VariantProps<typeof deliveryPickerVariants>;
