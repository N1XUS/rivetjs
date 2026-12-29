import "../../../out/generating-frame.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const generatingFrameVariants = tv({
  slots: {
    base: "generating-frame",
    chip: "generating-frame__chip",
    content: "generating-frame__content",
    error: "generating-frame__error",
    errorIcon: "generating-frame__error-icon",
    errorLabel: "generating-frame__error-label",
    field: "generating-frame__field",
    progress: "generating-frame__progress",
  },
});

export type GeneratingFrameVariants = VariantProps<typeof generatingFrameVariants>;
