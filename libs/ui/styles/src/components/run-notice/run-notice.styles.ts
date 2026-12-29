import "../run-mark/run-mark.styles.ts";
import "../../../out/run-notice.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const runNoticeVariants = tv({
  slots: {
    base: "run-notice",
    action: "run-notice__action",
    fold: "run-notice__fold",
    line: "run-notice__line",
    seat: "run-notice__seat",
    text: "run-notice__text",
  },
});

export type RunNoticeVariants = VariantProps<typeof runNoticeVariants>;
