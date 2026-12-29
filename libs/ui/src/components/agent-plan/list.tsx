import { useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { RunMark } from "../../utils/run-mark.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { DisclosureContent } from "../disclosure/disclosure.tsx";
import { SubStepsContext, usePlan } from "./context.ts";
import { ItemDetail, ItemRetry } from "./item-parts.tsx";
import { NO_STEPS } from "./status.ts";
import type { AgentPlanStatus, AgentPlanStep } from "./types.ts";

const SLOTS = agentPlanVariants();

/** Props of the part that the header folds away. */
export type AgentPlanContentProps = PartProps<"div">;

/** Holds the list, and folds away when the header is pressed. */
export const AgentPlanContent = (props: AgentPlanContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const plan = usePlan("AgentPlan.Content");
  if (!plan.isCollapsible)
    return (
      <div {...rest} class={composeSlotClassName(SLOTS.content, local.class)}>
        {local.children}
      </div>
    );
  return (
    <DisclosureContent {...(rest as {})} class={composeSlotClassName(SLOTS.content, local.class)}>
      {local.children}
    </DisclosureContent>
  );
};

/** Draws one step in place of our `AgentPlan.Item`. */
type DrawStep = (step: () => AgentPlanStep) => Content;

/** Props of the list, which takes every attribute of an `ol`. */
export interface AgentPlanListProps extends ElementProps<"ol"> {
  /** The items, or how a step of the plan is drawn. @default (step) => <AgentPlan.Item step={step()} /> */
  children?: Content | DrawStep;
}

/** Holds the items. Inside an item it lists the sub-steps of that item. */
export const AgentPlanList = (props: AgentPlanListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const plan = usePlan("AgentPlan.List");
  const steps = useContext(SubStepsContext) ?? plan.steps;
  const children = local.children;
  const isDrawing = typeof children === "function" && !isSlot(children);
  const draw = isDrawing ? (children as DrawStep) : undefined;
  /** The steps to draw a row for. Ids, not steps: a resumed page draws a row anew for another object, and nothing could move. */
  const ids = (): string[] => steps().map((step) => step.id);
  return (
    <ol
      {...rest}
      role="list"
      class={composeSlotClassName(SLOTS.list, local.class)}
      data-slot="agent-plan-list"
    >
      {children != null && !draw ? (
        (children as Content)
      ) : (
        <For each={ids} by={(id: string) => id}>
          {(id: () => string) => {
            let last: AgentPlanStep;
            /** Reads the step of this row, the last known one when it just left the list. */
            const step = (): AgentPlanStep => (last = steps().find((item) => item.id === id()) ?? last);
            return draw ? draw(step) : <AgentPlanItem step={step()} />;
          }}
        </For>
      )}
    </ol>
  );
};

/** What a function given as `marker` can read. */
export interface AgentPlanMarkerState {
  /** How the step of this item stands. */
  status: () => AgentPlanStatus;
  /** Draws our mark, to put something beside it. */
  defaultChildren: () => Content;
}

/** Props of one item, from a step of the plan or written out by hand. */
export interface AgentPlanItemProps extends Omit<PartProps<"li">, "title"> {
  /** A step of the plan: gives the title, the status, the detail, the sub-steps and Retry. The other props win over it. */
  step?: AgentPlanStep;
  /** What the step does, in a few words. */
  title?: Content;
  /** How the step stands, for its mark and its bar. @default "pending" */
  status?: AgentPlanStatus;
  /** One line under the title. Text changes with motion, digits in their place. */
  detail?: Content;
  /** Stands in place of the status mark: an icon, a number. */
  marker?: Content | ((state: AgentPlanMarkerState) => Content);
  /** Shows a Retry button while the step is failed. @default the `onRetry` of the plan, for a `step` */
  onRetry?: () => void;
  /** Content at the end of the title row, such as a button. */
  action?: Content;
  /** Sub-steps (`AgentPlan.List`) or any content, such as an `ApprovalCard`. @default the sub-steps of `step` */
  children?: Content;
  /** Whether the children are unfolded. @default while running, waiting or failed */
  isExpanded?: boolean;
}

/** One step: its mark, its words, Retry when it failed, and its sub-steps. */
export const AgentPlanItem = (props: AgentPlanItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "step",
    "title",
    "status",
    "detail",
    "marker",
    "onRetry",
    "action",
    "children",
    "isExpanded",
    "class",
  ]);
  const plan = usePlan("AgentPlan.Item");
  const isNested = useContext(SubStepsContext) !== null;
  /** How this step stands, by its own prop or by the plan. */
  const status = (): AgentPlanStatus => local.status ?? local.step?.status ?? "pending";
  /** Whether the sub-steps are unfolded: only a step at work needs them. */
  const isOpen = (): boolean => local.isExpanded ?? (status() !== "pending" && status() !== "done");
  /** The smaller steps of this one, for a list inside. */
  const subSteps = (): readonly AgentPlanStep[] => local.step?.steps ?? NO_STEPS;
  /** The line under the title, `undefined` when there is nothing to say. */
  const detail = (): Content => local.detail ?? local.step?.detail;
  /** Whether somebody can run this step again when it failed. */
  const canRetry = (): boolean => !!local.onRetry || (!!local.step && !!plan.onRetry());
  /** Runs the step again: its own handler, or the one of the plan. */
  const retry = (): void => {
    const step = local.step;
    if (local.onRetry) local.onRetry();
    else if (step) plan.onRetry()?.(step);
  };
  return (
    <li
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      tabIndex={canRetry() ? -1 : undefined}
      data-detail={detail() == null ? undefined : "true"}
      data-nested={isNested ? "true" : undefined}
      data-status={status()}
      data-agent-plan-item=""
      data-slot="agent-plan-item"
    >
      <span class={SLOTS.marker()} aria-hidden="true">
        {local.marker == null ? (
          <RunMark status={status()} />
        ) : (
          renderChildren(local.marker, { status, defaultChildren: () => <RunMark status={status()} /> })
        )}
      </span>
      <div class={SLOTS.itemBody()}>
        <div class={SLOTS.itemRow()}>
          <div class={SLOTS.itemWords()}>
            <div
              class={SLOTS.itemText()}
              aria-live={isNested ? undefined : "polite"}
              aria-atomic={isNested ? undefined : "true"}
            >
              <span class={SLOTS.itemTitle()}>{local.title ?? local.step?.title}</span>{" "}
              <span class={SLOTS.itemStatus()}>{plan.label(status())}</span>
            </div>
            <ItemDetail detail={detail()} />
          </div>
          {canRetry() && <ItemRetry isShown={status() === "failed"} onRetry={retry} />}
          {local.action}
        </div>
        <Provider token={SubStepsContext} value={subSteps}>
          {(local.children != null || subSteps().length > 0) && (
            <div class={SLOTS.fold()} data-open={isOpen() ? "true" : undefined} inert={!isOpen()}>
              <div class={SLOTS.foldInner()}>
                {/* Never reads the steps: the list would be made anew with each change, and its marks could not move. */}
                <div class={SLOTS.itemContent()}>{local.children ?? <AgentPlanList />}</div>
              </div>
            </div>
          )}
        </Provider>
      </div>
    </li>
  );
};
