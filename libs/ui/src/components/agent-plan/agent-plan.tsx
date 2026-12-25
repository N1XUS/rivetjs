// AgentPlan: the steps an agent works through, with details, sub-steps and retry.
// Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - From data (`steps`) or from parts (Header / Progress / Content / List / Item). No state of its own but the collapsed one (ui
//   `Disclosure`): the app owns the run and passes statuses.
// - Changes blend: the five status marks lie on top of each other and cross-fade; details, sub-steps and Retry are folded with
//   `grid-template` 0fr ↔ 1fr. Closed parts are `inert`.
// - Speech: the title and status of a top-level step form one polite, atomic live region, so a status change reads "Create the
//   sessions table, Done"; details and sub-steps stay silent.
// - No running look built in: `<AgentPlan steps={…}><BorderBeam isActive={…} /></AgentPlan>`.
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, CircleCheck, CircleDashed, CirclePause, RotateCcw } from "lucide";

import { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import { DisclosureContent, DisclosureHeading, DisclosureIndicator, DisclosureRoot, DisclosureTrigger } from "../disclosure/disclosure.tsx";
import type { DisclosureRootProps } from "../disclosure/disclosure.tsx";
import { ProgressBarFill, ProgressBarRoot, ProgressBarTrack } from "../progress-bar/progress-bar.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = agentPlanVariants();

type AgentPlanStatus = "pending" | "running" | "waiting" | "done" | "failed";

interface AgentPlanStep {
  id: string;
  title: string;
  status: AgentPlanStatus;
  /** One line under the title: what is happening, or why it failed. */
  detail?: string;
  /** Smaller steps, shown while this one is running, waiting or failed. */
  steps?: readonly AgentPlanStep[];
}

/** Texts of the plan. Every one has an English default. */
interface AgentPlanLabels {
  /** Header text while the plan runs. @default (done, total) => `${done} of ${total}` */
  progress: (done: number, total: number) => string;
  /** Accessible name of the progress bar. @default "Plan progress" */
  progressBar: string;
  /** Header text while a step waits or has failed. @default "Needs you" */
  attention: string;
  /** @default "Retry" */
  retry: string;
  /** @default "Not started" */
  pending: string;
  /** @default "Running" */
  running: string;
  /** @default "Waiting for you" */
  waiting: string;
  /** @default "Done" */
  done: string;
  /** @default "Failed" */
  failed: string;
}

const LABELS: AgentPlanLabels = {
  progress: (done, total) => `${done} of ${total}`,
  progressBar: "Plan progress",
  attention: "Needs you",
  retry: "Retry",
  pending: "Not started",
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
};

/** Status of a whole plan: a failed or waiting step wins, then a running one; done once every step is. */
const agentPlanStatus = (steps: readonly Pick<AgentPlanStep, "status">[]): AgentPlanStatus =>
  (["failed", "waiting", "running"] as const).find((status) => steps.some((step) => step.status === status)) ??
  (steps.length > 0 && steps.every((step) => step.status === "done") ? "done" : "pending");

interface AgentPlanContext {
  status: () => AgentPlanStatus;
  completed: () => number;
  total: () => number;
  title: () => Content;
  isCollapsible: boolean;
  label: <K extends keyof AgentPlanLabels>(key: K) => AgentPlanLabels[K];
}

const AgentPlanContext = createContext<AgentPlanContext | null>(null);
/** Inside an item: a list there holds sub-steps. */
const AgentPlanItemContext = createContext(false);

const usePlan = (): AgentPlanContext => {
  const plan = useContext(AgentPlanContext);
  if (!plan) throw new Error("AgentPlan parts must be rendered inside AgentPlan.");
  return plan;
};

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/
interface AgentPlanRootProps extends Omit<DisclosureRootProps, "class" | "children" | "title"> {
  /** What the plan is for. */
  title?: Content;
  /** The steps. The plan renders its header, progress bar and list from them. */
  steps?: readonly AgentPlanStep[];
  /** Shows a Retry button on a failed step. */
  onRetry?: (step: AgentPlanStep) => void;
  /** Progress bar under the header (with `steps`). @default true */
  showProgress?: boolean;
  /** The header folds the list away. @default true */
  isCollapsible?: boolean;
  /** Open at the start. @default true */
  defaultExpanded?: boolean;
  /** Status of the whole plan. @default from `steps` */
  status?: AgentPlanStatus;
  /** Finished steps, when the plan is built from parts. @default from `steps` */
  completed?: number;
  /** All steps, when the plan is built from parts. @default from `steps` */
  total?: number;
  /** Texts, for translation. */
  labels?: Partial<AgentPlanLabels>;
  /** With `steps`: extra content such as a `BorderBeam`. Without: the parts. */
  children?: Content;
  class?: string;
}

const NO_STEPS: readonly AgentPlanStep[] = [];

const AgentPlanRoot = (props: AgentPlanRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "title",
    "steps",
    "onRetry",
    "showProgress",
    "isCollapsible",
    "defaultExpanded",
    "status",
    "completed",
    "total",
    "labels",
  ]);
  const steps = (): readonly AgentPlanStep[] => local.steps ?? NO_STEPS;
  const isCollapsible = local.isCollapsible !== false;
  const onRetry = local.onRetry;
  const plan: AgentPlanContext = {
    status: () => local.status ?? agentPlanStatus(steps()),
    completed: () => local.completed ?? steps().filter((step) => step.status === "done").length,
    total: () => local.total ?? steps().length,
    title: () => local.title,
    isCollapsible,
    label: (key) => local.labels?.[key] ?? LABELS[key],
  };
  const parts = () => (
    <>
      {local.children}
      {local.steps && (
        <>
          <AgentPlanHeader />
          {local.showProgress !== false && <AgentPlanProgress />}
          <AgentPlanContent>
            <AgentPlanList>
              <AgentPlanSteps steps={steps()} onRetry={onRetry} />
            </AgentPlanList>
          </AgentPlanContent>
        </>
      )}
    </>
  );
  const body = () =>
    isCollapsible ? (
      <DisclosureRoot
        {...rest}
        class={composeSlotClassName(SLOTS.base, local.class)}
        defaultExpanded={local.defaultExpanded ?? true}
        data-slot="agent-plan"
        {...({ "data-status": plan.status } as {})}
      >
        {parts()}
      </DisclosureRoot>
    ) : (
      <div {...(rest as {})} class={composeSlotClassName(SLOTS.base, local.class)} data-slot="agent-plan" data-status={plan.status()}>
        {parts()}
      </div>
    );
  return (
    <Provider token={AgentPlanContext} value={plan}>
      {body()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Header and progress
 * -----------------------------------------------------------------------------------------------*/
interface AgentPlanHeaderProps {
  /** @default the plan's `title` */
  children?: Content;
  /** Heading level. @default 3 */
  level?: number;
  class?: string;
}

/** The title and "3 of 6"; a button that folds the list when the plan is collapsible. */
const AgentPlanHeader = (props: AgentPlanHeaderProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "level", "class"]);
  const plan = usePlan();
  const text = (): string => {
    const status = plan.status();
    if (status === "failed" || status === "waiting") return plan.label("attention");
    if (status === "done") return plan.label("done");
    return plan.total() ? plan.label("progress")(plan.completed(), plan.total()) : "";
  };
  const content = () => (
    <>
      <span class={SLOTS.title()}>{local.children ?? plan.title()}</span>
      <span class={SLOTS.count()} data-slot="agent-plan-count">
        {text()}
      </span>
    </>
  );
  if (!plan.isCollapsible)
    return (
      <DisclosureHeading class={composeSlotClassName(SLOTS.header, local.class)} level={local.level ?? 3} data-slot="agent-plan-header">
        {content()}
      </DisclosureHeading>
    );
  return (
    <DisclosureHeading class={SLOTS.heading()} level={local.level ?? 3}>
      <DisclosureTrigger class={composeSlotClassName(SLOTS.header, local.class)} data-slot="agent-plan-header">
        {content()}
        <DisclosureIndicator class={SLOTS.indicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** ui `ProgressBar` cut into one segment per step. */
const AgentPlanProgress = (props: { class?: string }): JSX.Element => {
  const plan = usePlan();
  const color = (): "danger" | "warning" | "accent" => {
    const status = plan.status();
    return status === "failed" ? "danger" : status === "waiting" ? "warning" : "accent";
  };
  return (
    <ProgressBarRoot
      aria-label={plan.label("progressBar")}
      class={composeSlotClassName(SLOTS.progress, props.class)}
      color={color()}
      size="sm"
      value={plan.completed()}
      maxValue={plan.total() || 1}
      valueLabel={plan.label("progress")(plan.completed(), plan.total())}
    >
      <ProgressBarTrack class={SLOTS.track()} style={{ "--agent-plan-steps": String(plan.total() || 1) }}>
        <ProgressBarFill />
      </ProgressBarTrack>
    </ProgressBarRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * List
 * -----------------------------------------------------------------------------------------------*/
interface AgentPlanContentProps {
  children?: Content;
  class?: string;
}

/** The part the header folds away. */
const AgentPlanContent = (props: AgentPlanContentProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const plan = usePlan();
  if (!plan.isCollapsible) return <div class={composeSlotClassName(SLOTS.content, local.class)}>{local.children}</div>;
  return <DisclosureContent class={composeSlotClassName(SLOTS.content, local.class)}>{local.children}</DisclosureContent>;
};

type ListProps = Omit<JSX.IntrinsicElements["ol"], "class" | "children"> & { class?: string; children?: Content };

/** Holds the items. Inside an item: its sub-steps. */
const AgentPlanList = (props: ListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <ol {...rest} role="list" class={composeSlotClassName(SLOTS.list, local.class)} data-slot="agent-plan-list">
      {local.children}
    </ol>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Item
 * -----------------------------------------------------------------------------------------------*/
const MARKS: readonly (readonly [AgentPlanStatus, IconNode])[] = [
  ["pending", CircleDashed],
  ["waiting", CirclePause],
  ["done", CircleCheck],
  ["failed", CircleAlert],
];

interface AgentPlanItemProps extends Omit<JSX.IntrinsicElements["li"], "class" | "children" | "title"> {
  title?: Content;
  /** @default "pending" */
  status?: AgentPlanStatus;
  /** One line under the title. */
  detail?: Content;
  /** Shows a Retry button while the step is failed. */
  onRetry?: () => void;
  /** Content at the end of the title row, such as a button. */
  action?: Content;
  /** Sub-steps (`AgentPlan.List`) or any content, such as an `ApprovalCard`. */
  children?: Content;
  /** Show the children. @default while running, waiting or failed */
  isExpanded?: boolean;
  class?: string;
}

const AgentPlanItem = (props: AgentPlanItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["title", "status", "detail", "onRetry", "action", "children", "isExpanded", "class"]);
  const plan = usePlan();
  const isNested = useContext(AgentPlanItemContext);
  const status = (): AgentPlanStatus => local.status ?? "pending";
  const isOpen = (): boolean => local.isExpanded ?? (status() !== "pending" && status() !== "done");
  const onRetry = local.onRetry;
  let last: Content;
  // Holds the text while the line folds away.
  const detail = (): Content => (last = local.detail ?? last);
  return (
    <li
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      tabIndex={onRetry ? -1 : undefined}
      data-nested={isNested ? "true" : undefined}
      data-status={status()}
      data-slot="agent-plan-item"
    >
      <span class={SLOTS.marker()} aria-hidden="true">
        <For each={() => MARKS} by={(mark: (typeof MARKS)[number]) => mark[0]}>
          {(mark: () => (typeof MARKS)[number]) => (
            <Icon icon={mark()[1]} size={18} class={SLOTS.mark()} data-active={status() === mark()[0] ? "true" : undefined} />
          )}
        </For>
        <span class={SLOTS.mark()} data-active={status() === "running" ? "true" : undefined}>
          <SpinnerRoot color="current" role="presentation" aria-label={undefined} />
        </span>
      </span>
      <div class={SLOTS.itemBody()}>
        <div class={SLOTS.itemRow()}>
          <div class={SLOTS.itemText()} aria-live={isNested ? undefined : "polite"} aria-atomic={isNested ? undefined : "true"}>
            <span class={SLOTS.itemTitle()}>{local.title}</span> <span class={SLOTS.itemStatus()}>{plan.label(status())}</span>
          </div>
          {onRetry && (
            <div class={SLOTS.retry()} data-open={status() === "failed" ? "true" : undefined} inert={status() !== "failed"}>
              <div class={SLOTS.foldInner()}>
                <ButtonRoot
                  size="sm"
                  variant="secondary"
                  onPress={(event) => {
                    // The button folds away with the new status: keep focus on the step.
                    (event.target as Element).closest<HTMLElement>("[data-slot=agent-plan-item]")?.focus({ preventScroll: true });
                    onRetry();
                  }}
                >
                  <Icon icon={RotateCcw} size={16} aria-hidden="true" />
                  {plan.label("retry")}
                </ButtonRoot>
              </div>
            </div>
          )}
          {local.action}
        </div>
        <div class={SLOTS.fold()} data-open={local.detail == null ? undefined : "true"} inert={local.detail == null}>
          <div class={SLOTS.foldInner()}>
            <div class={SLOTS.detail()}>{detail()}</div>
          </div>
        </div>
        {local.children != null && (
          <div class={SLOTS.fold()} data-open={isOpen() ? "true" : undefined} inert={!isOpen()}>
            <div class={SLOTS.foldInner()}>
              <div class={SLOTS.itemContent()}>
                <Provider token={AgentPlanItemContext} value={true}>
                  {local.children}
                </Provider>
              </div>
            </div>
          </div>
        )}
      </div>
    </li>
  );
};

/**
 * The rows of a list of steps. The list goes over the ids, not the step objects: a resumed page renders a row anew when its item
 * is another object, and the status change of that row would be a cut instead of a cross-fade.
 */
const AgentPlanSteps = (props: { steps: readonly AgentPlanStep[]; onRetry?: ((step: AgentPlanStep) => void) | undefined }): JSX.Element => {
  const onRetry = props.onRetry;
  const ids = (): string[] => props.steps.map((step) => step.id);
  return (
    <For each={ids} by={(id: string) => id}>
      {(id: () => string) => {
        let last: AgentPlanStep;
        // A step that just left the list is read once more before its row goes.
        const step = (): AgentPlanStep => (last = props.steps.find((item) => item.id === id()) ?? last);
        return <AgentPlanStepItem step={step()} onRetry={onRetry} />;
      }}
    </For>
  );
};

/** One step of `steps`, with its sub-steps. */
const AgentPlanStepItem = (props: { step: AgentPlanStep; onRetry?: ((step: AgentPlanStep) => void) | undefined }): JSX.Element => {
  const step = (): AgentPlanStep => props.step;
  const onRetry = props.onRetry;
  const hasSteps = (): boolean => !!step().steps?.length;
  return (
    <AgentPlanItem
      title={step().title}
      status={step().status}
      detail={step().detail}
      onRetry={onRetry ? () => onRetry(step()) : undefined}
      isExpanded={hasSteps() ? undefined : false}
    >
      {hasSteps() && (
        <AgentPlanList>
          <AgentPlanSteps steps={step().steps ?? NO_STEPS} />
        </AgentPlanList>
      )}
    </AgentPlanItem>
  );
};

export { AgentPlanRoot, AgentPlanHeader, AgentPlanProgress, AgentPlanContent, AgentPlanList, AgentPlanItem, agentPlanStatus };
export type {
  AgentPlanStatus,
  AgentPlanStep,
  AgentPlanLabels,
  AgentPlanRootProps,
  AgentPlanHeaderProps,
  AgentPlanContentProps,
  AgentPlanItemProps,
  ListProps as AgentPlanListProps,
};
