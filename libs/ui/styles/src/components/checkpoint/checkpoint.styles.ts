import "../../../out/checkpoint.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const checkpointVariants = tv({
  slots: {
    base: "checkpoint",
    action: "checkpoint__action",
    clip: "checkpoint__clip",
    icon: "checkpoint__icon",
    later: "checkpoint__later",
    line: "checkpoint__line",
    messages: "checkpoint__messages",
    text: "checkpoint__text",
  },
});

export type CheckpointVariants = VariantProps<typeof checkpointVariants>;
