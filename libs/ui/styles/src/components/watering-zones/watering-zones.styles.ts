import "../../../out/home-map.css";
import "../../../out/watering-zones.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const wateringZonesVariants = tv({
  slots: {
    actions: "watering-zones__actions",
    axis: "watering-zones__axis",
    back: "watering-zones__back",
    band: "watering-zones__band",
    base: "watering-zones",
    coming: "watering-zones__coming",
    curve: "watering-zones__curve",
    done: "watering-zones__done",
    dot: "watering-zones__dot",
    fill: "watering-zones__fill",
    gear: "watering-zones__gear",
    go: "watering-zones__go",
    grip: "watering-zones__grip",
    hours: "watering-zones__hours",
    icons: "watering-zones__icons",
    knob: "watering-zones__knob",
    knobs: "watering-zones__knobs",
    lane: "watering-zones__lane",
    limit: "watering-zones__limit",
    line: "watering-zones__line",
    live: "watering-zones__live",
    lost: "watering-zones__lost",
    map: "watering-zones__map",
    name: "watering-zones__name",
    now: "watering-zones__now",
    outline: "watering-zones__outline",
    past: "watering-zones__past",
    planned: "watering-zones__planned",
    pressure: "watering-zones__pressure",
    pump: "watering-zones__pump",
    pumpName: "watering-zones__pump-name",
    rail: "watering-zones__rail",
    rests: "watering-zones__rests",
    row: "watering-zones__row",
    setting: "watering-zones__setting",
    settingLabel: "watering-zones__setting-label",
    settings: "watering-zones__settings",
    stage: "watering-zones__stage",
    time: "watering-zones__time",
    value: "watering-zones__value",
    zoneActions: "watering-zones__zone-actions",
  },
});

export type WateringZonesVariants = VariantProps<typeof wateringZonesVariants>;
