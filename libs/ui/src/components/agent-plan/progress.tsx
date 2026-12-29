import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ProgressBarRoot } from "../progress-bar/progress-bar.tsx";
import type { ProgressBarRootProps } from "../progress-bar/progress-bar.tsx";
import { usePlan } from "./context.ts";
import { progressOf } from "./status.ts";
import type { AgentPlanStatus } from "./types.ts";

const SLOTS = agentPlanVariants();

/** Props of our ProgressBar that follow from the plan, so an app cannot set them. */
type OwnedByPlan = "value" | "maxValue" | "minValue";

/** Props of the bars, with a class as plain text. */
type AgentPlanProgressProps = Omit<ProgressBarRootProps, "class" | "children" | OwnedByPlan> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** One bar per step; each fills by itself. */
export const AgentPlanProgress = (props: AgentPlanProgressProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const plan = usePlan("AgentPlan.Progress");
  /** How much of the bar at this place is filled, from 0 to 1. */
  const shareAt = (index: number): number => {
    const step = plan.steps()[index];
    if (step) return progressOf(step);
    return index < plan.completed() ? 1 : 0;
  };
  /** Status of the bar at this place. Without steps the one after the finished ones is where the plan stands. */
  const statusAt = (index: number): AgentPlanStatus => {
    const step = plan.steps()[index];
    if (step) return step.status;
    if (index < plan.completed()) return "done";
    return index === plan.completed() ? plan.status() : "pending";
  };
  return (
    <ProgressBarRoot
      aria-label={plan.label("progressBar")}
      size="sm"
      {...rest}
      class={composeSlotClassName(SLOTS.progress, local.class)}
      value={plan.completed()}
      maxValue={plan.total() || 1}
      valueLabel={plan.label("progress")(plan.completed(), plan.total())}
    >
      <span class={SLOTS.track()} style={{ "--agent-plan-steps": String(plan.total() || 1) }}>
        <For
          each={() => Array.from({ length: plan.total() }, (_, index) => index)}
          by={(index: number) => index}
        >
          {(index: () => number) => (
            <span
              class={SLOTS.segment()}
              data-status={statusAt(index())}
              style={{
                "--agent-plan-share": String(shareAt(index())),
                "--agent-plan-index": String(index()),
              }}
            />
          )}
        </For>
      </span>
    </ProgressBarRoot>
  );
};
