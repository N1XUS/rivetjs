import "../run-mark/run-mark.styles.ts";
import "../../../out/agent-plan.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const agentPlanVariants = tv({
  slots: {
    action: "agent-plan__action",
    bar: "agent-plan__bar",
    base: "agent-plan",
    content: "agent-plan__content",
    count: "agent-plan__count",
    detail: "agent-plan__detail",
    fold: "agent-plan__fold",
    foldInner: "agent-plan__fold-inner",
    header: "agent-plan__header",
    heading: "agent-plan__heading",
    indicator: "agent-plan__indicator",
    item: "agent-plan__item",
    itemBody: "agent-plan__item-body",
    itemContent: "agent-plan__item-content",
    itemRow: "agent-plan__item-row",
    itemStatus: "agent-plan__item-status",
    itemText: "agent-plan__item-text",
    itemTitle: "agent-plan__item-title",
    itemWords: "agent-plan__item-words",
    list: "agent-plan__list",
    marker: "agent-plan__marker",
    progress: "agent-plan__progress",
    retry: "agent-plan__retry",
    segment: "agent-plan__segment",
    title: "agent-plan__title",
    track: "agent-plan__track",
  },
});

export type AgentPlanVariants = VariantProps<typeof agentPlanVariants>;
