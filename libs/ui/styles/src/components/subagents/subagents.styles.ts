import "../run-mark/run-mark.styles.ts";
import "../../../out/subagents.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const subagentsVariants = tv({
  slots: {
    base: "subagents",
    body: "subagents__body",
    count: "subagents__count",
    detail: "subagents__detail",
    header: "subagents__header",
    heading: "subagents__heading",
    indicator: "subagents__indicator",
    item: "subagents__item",
    list: "subagents__list",
    name: "subagents__name",
    retry: "subagents__retry",
    title: "subagents__title",
  },
});

export type SubagentsVariants = VariantProps<typeof subagentsVariants>;
