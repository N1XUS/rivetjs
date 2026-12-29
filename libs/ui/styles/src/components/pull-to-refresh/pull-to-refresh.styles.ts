import "../../../out/pull-to-refresh.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const pullToRefreshVariants = tv({
  slots: {
    base: "pull-to-refresh",
    button: "pull-to-refresh__button",
    content: "pull-to-refresh__content",
    indicator: "pull-to-refresh__indicator",
    ring: "pull-to-refresh__ring",
    status: "pull-to-refresh__status",
  },
});

export type PullToRefreshVariants = VariantProps<typeof pullToRefreshVariants>;
