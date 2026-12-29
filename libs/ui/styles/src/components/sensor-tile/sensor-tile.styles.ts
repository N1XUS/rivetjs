import "../../../out/sensor-tile.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const sensorTileVariants = tv({
  slots: {
    action: "sensor-tile__action",
    back: "sensor-tile__back",
    band: "sensor-tile__band",
    base: "sensor-tile",
    copy: "sensor-tile__copy",
    dot: "sensor-tile__dot",
    extra: "sensor-tile__extra",
    group: "sensor-tile-group",
    hour: "sensor-tile__hour",
    hours: "sensor-tile__hours",
    input: "sensor-tile__input",
    line: "sensor-tile__line",
    live: "sensor-tile__live",
    mark: "sensor-tile__mark",
    marks: "sensor-tile__marks",
    name: "sensor-tile__name",
    note: "sensor-tile__note",
    plot: "sensor-tile__plot",
    pool: "sensor-tile__pool",
    stop: "sensor-tile__stop",
    text: "sensor-tile__text",
    value: "sensor-tile__value",
    water: "sensor-tile__water",
    wave: "sensor-tile__wave",
    window: "sensor-tile__window",
  },
});

export type SensorTileVariants = VariantProps<typeof sensorTileVariants>;
