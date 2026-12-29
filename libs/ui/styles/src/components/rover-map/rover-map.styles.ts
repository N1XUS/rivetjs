import "../../../out/home-map.css";
import "../../../out/segment.css";
import "../../../out/rover-map.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const roverMapVariants = tv({
  slots: {
    actions: "rover-map__actions",
    base: "rover-map",
    body: "rover-map__body",
    dock: "rover-map__dock",
    eye: "rover-map__eye",
    go: "rover-map__go",
    home: "rover-map__home",
    icons: "rover-map__icons",
    line: "rover-map__line",
    live: "rover-map__live",
    map: "rover-map__map",
    name: "rover-map__name",
    number: "rover-map__number",
    pick: "rover-map__pick",
    rim: "rover-map__rim",
    robot: "rover-map__robot",
    robots: "rover-map__robots",
    shade: "rover-map__shade",
    track: "rover-map__track",
  },
});

export type RoverMapVariants = VariantProps<typeof roverMapVariants>;
