import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { DisclosureHeading, DisclosureIndicator, DisclosureTrigger } from "../disclosure/disclosure.tsx";
import type { DisclosureIndicatorProps, DisclosureTriggerProps } from "../disclosure/disclosure.tsx";
import { usePlan } from "./context.ts";

const SLOTS = agentPlanVariants();

/** Props of the header. Those not listed here go to the button that folds the list. */
export interface AgentPlanHeaderProps extends Omit<DisclosureTriggerProps, "class" | "children"> {
  /** What stands in the header. @default `Title`, `Count` and, when the plan folds, `Indicator` */
  children?: Content;
  /** Stands beside the button that folds the list, such as a Stop button. */
  action?: Content;
  /** Level of the heading, to fit the page around. @default 3 */
  level?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Class of the heading around the button. */
  headingClass?: string;
}

/** The title and how far the plan is; a button that folds the list when the plan is collapsible. */
export const AgentPlanHeader = (props: AgentPlanHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "action", "level", "class", "headingClass"]);
  const plan = usePlan("AgentPlan.Header");
  return (
    <div class={SLOTS.bar()}>
      {plan.isCollapsible ? (
        <DisclosureHeading
          class={composeSlotClassName(SLOTS.heading, local.headingClass)}
          level={local.level ?? 3}
        >
          <DisclosureTrigger
            {...rest}
            class={composeSlotClassName(SLOTS.header, local.class)}
            data-slot="agent-plan-header"
          >
            {local.children ?? <DefaultHeader />}
          </DisclosureTrigger>
        </DisclosureHeading>
      ) : (
        <DisclosureHeading
          class={composeSlotClassName(SLOTS.header, local.class)}
          level={local.level ?? 3}
          data-slot="agent-plan-header"
        >
          {local.children ?? <DefaultHeader />}
        </DisclosureHeading>
      )}
      {local.action != null && <div class={SLOTS.action()}>{local.action}</div>}
    </div>
  );
};

/** What stands in a header without children. */
const DefaultHeader = (): JSX.Element => {
  const plan = usePlan("AgentPlan.Header");
  return (
    <>
      <AgentPlanTitle />
      <AgentPlanCount />
      {plan.isCollapsible && <AgentPlanIndicator />}
    </>
  );
};

/** Says what the plan is for. @default the plan's `title` */
export const AgentPlanTitle = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const plan = usePlan("AgentPlan.Title");
  return (
    <span {...rest} class={composeSlotClassName(SLOTS.title, local.class)}>
      {local.children ?? plan.title()}
    </span>
  );
};

/** Says "3 of 6", "Needs you" or "Done" beside the title. */
export const AgentPlanCount = (props: ElementProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const plan = usePlan("AgentPlan.Count");
  /** Picks the words: what needs a person comes before the count. */
  const text = (): string => {
    const status = plan.status();
    if (status === "failed" || status === "waiting") return plan.label("attention");
    if (status === "done") return plan.label("done");
    return plan.total() ? plan.label("progress")(plan.completed(), plan.total()) : "";
  };
  return (
    <span data-slot="agent-plan-count" {...rest} class={composeSlotClassName(SLOTS.count, local.class)}>
      <StatusLine words={text()} />
    </span>
  );
};

/** Props of the arrow, with a class as plain text. */
type AgentPlanIndicatorProps = Omit<DisclosureIndicatorProps, "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The arrow of a plan that folds. */
export const AgentPlanIndicator = (props: AgentPlanIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <DisclosureIndicator {...rest} class={composeSlotClassName(SLOTS.indicator, local.class)} />;
};
