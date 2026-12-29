import "../../../out/camera-tile.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const cameraTileVariants = tv({
  slots: {
    bar: "camera-tile__bar",
    bars: "camera-tile__bars",
    base: "camera-tile",
    caption: "camera-tile__caption",
    cover: "camera-tile__cover",
    dot: "camera-tile__dot",
    ends: "camera-tile__ends",
    frame: "camera-tile__frame",
    icons: "camera-tile__icons",
    input: "camera-tile__input",
    lid: "camera-tile__lid",
    live: "camera-tile__live",
    lost: "camera-tile__lost",
    mark: "camera-tile__mark",
    marks: "camera-tile__marks",
    needle: "camera-tile__needle",
    over: "camera-tile__over",
    picture: "camera-tile__picture",
    preview: "camera-tile__preview",
    rail: "camera-tile__rail",
    retry: "camera-tile__retry",
    row: "camera-tile__row",
    status: "camera-tile__status",
    tag: "camera-tile__tag",
    talk: "camera-tile__talk",
    thumbnail: "camera-tile__thumbnail",
    track: "camera-tile__track",
    view: "camera-tile__view",
  },
});

export type CameraTileVariants = VariantProps<typeof cameraTileVariants>;
