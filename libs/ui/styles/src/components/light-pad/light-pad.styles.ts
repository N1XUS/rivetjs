import "../../../out/light-pad.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const lightPadVariants = tv({
  slots: {
    base: "light-pad",
    brightness: "light-pad__brightness",
    dot: "light-pad__dot",
    field: "light-pad__field",
    frame: "light-pad__frame",
    header: "light-pad__header",
    hues: "light-pad__hues",
    label: "light-pad__label",
    live: "light-pad__live",
    mode: "light-pad__mode",
    modes: "light-pad__modes",
    preset: "light-pad__preset",
    presets: "light-pad__presets",
    retry: "light-pad__retry",
    status: "light-pad__status",
    swatch: "light-pad__swatch",
    text: "light-pad__text",
    veil: "light-pad__veil",
    whites: "light-pad__whites",
  },
});

export type LightPadVariants = VariantProps<typeof lightPadVariants>;
