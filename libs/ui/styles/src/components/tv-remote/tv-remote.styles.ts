import "../../../out/tv-remote.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const tvRemoteVariants = tv({
  slots: {
    arrow: "tv-remote__arrow",
    base: "tv-remote",
    caption: "tv-remote__caption",
    controls: "tv-remote__controls",
    dark: "tv-remote__dark",
    full: "tv-remote__full",
    icons: "tv-remote__icons",
    input: "tv-remote__input",
    item: "tv-remote__item",
    key: "tv-remote__key",
    keys: "tv-remote__keys",
    knob: "tv-remote__knob",
    level: "tv-remote__level",
    pad: "tv-remote__pad",
    percent: "tv-remote__percent",
    progress: "tv-remote__progress",
    row: "tv-remote__row",
    screen: "tv-remote__screen",
    screenLevel: "tv-remote__screen-level",
    screenVolume: "tv-remote__screen-volume",
    shelf: "tv-remote__shelf",
    shelfTitle: "tv-remote__shelf-title",
    shelves: "tv-remote__shelves",
    status: "tv-remote__status",
    volume: "tv-remote__volume",
  },
});

export type TvRemoteVariants = VariantProps<typeof tvRemoteVariants>;
