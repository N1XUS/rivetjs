import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { DisclosureRoot } from "../disclosure/disclosure.tsx";
import type { DisclosureRootProps } from "../disclosure/disclosure.tsx";
import { AgentPlanContext } from "./context.ts";
import type { AgentPlanContextValue } from "./context.ts";
import { AgentPlanHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { AgentPlanLabels } from "./labels.ts";
import { AgentPlanContent, AgentPlanList } from "./list.tsx";
import { AgentPlanProgress } from "./progress.tsx";
import { agentPlanStatus, countDone, NO_STEPS } from "./status.ts";
import type { AgentPlanStatus, AgentPlanStep } from "./types.ts";

const SLOTS = agentPlanVariants();

/** What an app passes to `AgentPlan.Root` to describe the work and hear about a retry. */
export interface AgentPlanRootProps extends Omit<DisclosureRootProps, "class" | "children" | "title"> {
  /** What the plan is for, shown in the header. */
  title?: Content;
  /** The steps. The header, the bars and the list read them. */
  steps?: readonly AgentPlanStep[];
  /** Runs a failed step again, and gives such a step a Retry button. */
  onRetry?: (step: AgentPlanStep) => void;
  /** Lets the header fold the list away. Read once at mount. @default true */
  isCollapsible?: boolean;
  /** Whether the list is open at the start. @default true */
  defaultExpanded?: boolean;
  /** Status of the whole plan, when you know better. @default from `steps` */
  status?: AgentPlanStatus;
  /** Finished steps, when the plan is built from parts. @default from `steps` */
  completed?: number;
  /** All steps, when the plan is built from parts. @default from `steps` */
  total?: number;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<AgentPlanLabels>;
  /** The parts, in your order, with anything of yours between them. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Holds the plan and draws only what you put inside. The app owns the run and passes the statuses. */
export const AgentPlanRoot = (props: AgentPlanRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "title",
    "steps",
    "onRetry",
    "isCollapsible",
    "defaultExpanded",
    "status",
    "completed",
    "total",
    "labels",
  ]);
  /** The steps of the app, or none for a plan built from parts. */
  const steps = (): readonly AgentPlanStep[] => local.steps ?? NO_STEPS;
  const isCollapsible = local.isCollapsible !== false;
  const plan: AgentPlanContextValue = {
    status: () => local.status ?? agentPlanStatus(steps()),
    completed: () => local.completed ?? countDone(steps()),
    total: () => local.total ?? steps().length,
    title: () => local.title,
    steps,
    onRetry: () => local.onRetry,
    isCollapsible,
    label: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
  };
  return (
    <Provider token={AgentPlanContext} value={plan}>
      {isCollapsible ? (
        <DisclosureRoot
          {...rest}
          class={composeSlotClassName(SLOTS.base, local.class)}
          defaultExpanded={local.defaultExpanded ?? true}
          data-slot="agent-plan"
          {...({ "data-status": plan.status } as {})}
        >
          {local.children}
        </DisclosureRoot>
      ) : (
        <div
          {...(rest as {})}
          class={composeSlotClassName(SLOTS.base, local.class)}
          data-slot="agent-plan"
          data-status={plan.status()}
        >
          {local.children}
        </div>
      )}
    </Provider>
  );
};

/** What an app passes to `AgentPlan`, which draws all parts by itself. */
export interface AgentPlanProps extends AgentPlanRootProps {
  /** Shows the bars under the header. @default true */
  showProgress?: boolean;
  /** Extra content before our parts, such as a `BorderBeam`. */
  children?: Content;
}

/** Draws the header, the bars and the list from `steps`. */
export const AgentPlanPreset = (props: AgentPlanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "showProgress"]);
  return (
    <AgentPlanRoot {...rest}>
      {local.children}
      <AgentPlanHeader />
      {local.showProgress !== false && <AgentPlanProgress />}
      <AgentPlanContent>
        <AgentPlanList />
      </AgentPlanContent>
    </AgentPlanRoot>
  );
};
