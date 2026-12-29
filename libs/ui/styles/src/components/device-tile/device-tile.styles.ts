import "../../../out/device-tile.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const deviceTileVariants = tv({
  slots: {
    back: "device-tile__back",
    bar: "device-tile__bar",
    bars: "device-tile__bars",
    base: "device-tile",
    close: "device-tile__close",
    detail: "device-tile__detail",
    expand: "device-tile__expand",
    extra: "device-tile__extra",
    face: "device-tile__face",
    fill: "device-tile__fill",
    group: "device-tile-group",
    history: "device-tile__history",
    hours: "device-tile__hours",
    icon: "device-tile__icon",
    level: "device-tile__level",
    live: "device-tile__live",
    name: "device-tile__name",
    option: "device-tile__option",
    options: "device-tile__options",
    panel: "device-tile__panel",
    picture: "device-tile__picture",
    power: "device-tile__power",
    ring: "device-tile__ring",
    status: "device-tile__status",
    timer: "device-tile__timer",
    timerText: "device-tile__timer-text",
  },
});

export type DeviceTileVariants = VariantProps<typeof deviceTileVariants>;
