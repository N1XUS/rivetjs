import type { DisclosureProps } from "@rivetjs/cdk/disclosure";
import { useLocale } from "@rivetjs/cdk/i18n";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chainOfThoughtVariants } from "../../../styles/src/components/chain-of-thought/index.ts";
import { autoFold } from "../../utils/auto-fold.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { CountLine } from "../../utils/count-line.tsx";
import { splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";
import { RunMark } from "../../utils/run-mark.tsx";
import type { RunMarkStatus } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import {
  DisclosureBody,
  DisclosureContent,
  DisclosureHeading,
  DisclosureIndicator,
  DisclosureRoot,
  DisclosureTrigger,
} from "../disclosure/disclosure.tsx";
import { TextShimmerRoot } from "../text-shimmer/text-shimmer.tsx";

const SLOTS = chainOfThoughtVariants();

/** Props of the line and the steps below it as a whole. */
interface ChainOfThoughtRootProps extends Omit<
  DisclosureProps,
  "class" | "children" | "isExpanded" | "render"
> {
  /** Whether the agent still works, which lets the label shimmer: a value or an accessor. */
  isStreaming?: boolean | (() => boolean);
  /** Open or folded: a value, an accessor or a two-way Signal. */
  isExpanded?: boolean | Signal<boolean> | (() => boolean);
  /**
   * Whether the steps are open at the start, while you do not set `isExpanded`.
   *
   * @default while it is streaming
   */
  defaultExpanded?: boolean;
  /**
   * Opens the steps when a run begins and folds them a moment after its end, unless somebody has pressed the
   * line or is busy in them.
   *
   * @default true
   */
  isAutoFolding?: boolean;
  /** The parts: `ChainOfThought.Trigger`, then `ChainOfThought.Content`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Milliseconds from the end to the fold: the last step gets its result and the words are read. */
const FOLD_AFTER = 1300;

/**
 * The steps behind an answer in one line that opens. It plays while the agent works and folds when it is
 * done.
 */
const ChainOfThoughtRoot = (props: ChainOfThoughtRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "defaultExpanded",
    "isAutoFolding",
    "isExpanded",
    "isStreaming",
    "onExpandedChange",
    "ref",
  ]);
  const root = createRef<HTMLElement>();
  /** Whether the agent works now, read from the value or the accessor of the app. */
  const isStreaming = (): boolean => {
    const value = local.isStreaming;
    return (typeof value === "function" ? value() : value) === true;
  };
  const own = signal(untrack(() => local.defaultExpanded ?? isStreaming()));
  const fold = autoFold({
    own,
    given: () => local.isExpanded,
    onChange: (next) => local.onExpandedChange?.(next),
    phase: () => (isStreaming() ? "working" : "passed"),
    content: () => root()?.querySelector("[data-slot=chain-of-thought-content]"),
    delay: FOLD_AFTER,
    isEnabled: () => local.isAutoFolding !== false,
  });
  clientEffect(() => fold.follow(), { when: "interaction" });
  onCleanup(fold.stop);
  return (
    <DisclosureRoot
      data-chain-of-thought=""
      {...rest}
      ref={(element: HTMLDivElement | null) => {
        if (element) (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element as never, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      isExpanded={fold.isExpanded()}
      onExpandedChange={fold.toggle}
      {...({
        /** Lets the label shimmer by CSS while the agent works. */
        "data-streaming": () => (isStreaming() ? "true" : undefined),
      } as {})}
    >
      {local.children}
    </DisclosureRoot>
  );
};

/** Props of the line that is pressed to open and fold the steps. */
interface ChainOfThoughtTriggerProps {
  /**
   * The words of the line: "Thinking", then "Found two venues in". New ones take the place of the old ones
   * with motion.
   */
  label?: string;
  /** How long it has taken, in milliseconds. Shown in whole seconds, from the first one on. */
  duration?: number;
  /** Writes `duration` in your own way or language. @default (milliseconds, locale) => "5 s", "1 min 12 s" */
  formatDuration?: (milliseconds: number, locale: string) => string;
  /** Your own content in place of `label` and `duration`. */
  children?: Content;
  /** A lucide icon before the label. Without one nothing stands there. */
  icon?: IconNode | null;
  /** The level of the heading around the line, for the outline of the page. @default 3 */
  level?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Writes a duration as "5 s" or "1 min 12 s" in the digits of the locale, and nothing under one second. */
const secondsOf = (milliseconds: number, locale: string): string => {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  if (!seconds) return "";
  const whole = new Intl.NumberFormat(locale, { useGrouping: false });
  return seconds < 60
    ? `${whole.format(seconds)} s`
    : `${whole.format(Math.floor(seconds / 60))} min ${whole.format(seconds % 60)} s`;
};

/** The time after the label, whose digits roll when it grows. */
const ChainOfThoughtDuration = (props: {
  /** How long it has taken. `undefined` shows nothing. */
  milliseconds: number | undefined;
  /** Writes the time for the locale of the page. */
  format: (milliseconds: number, locale: string) => string;
}): JSX.Element => {
  const { locale } = useLocale();
  const digits = rolledText();
  return (
    <span
      ref={(element: Element) => digits.on(element)}
      class={SLOTS.duration()}
      data-slot="chain-of-thought-duration"
    >
      {digits.show(
        props.milliseconds === undefined ? "" : props.format(props.milliseconds, locale),
        props.milliseconds,
      )}
    </span>
  );
};

/** The line that says what happens and for how long. A press on it shows or folds the steps. */
const ChainOfThoughtTrigger = (props: ChainOfThoughtTriggerProps): JSX.Element => {
  const [local] = splitLive(props, [
    "class",
    "children",
    "duration",
    "formatDuration",
    "icon",
    "label",
    "level",
  ]);
  return (
    <DisclosureHeading class={SLOTS.heading()} level={local.level ?? 3}>
      <DisclosureTrigger
        class={composeSlotClassName(SLOTS.trigger, local.class)}
        data-slot="chain-of-thought-trigger"
      >
        {local.icon ? (
          <Icon icon={local.icon} size={16} class={SLOTS.triggerIcon()} aria-hidden="true" />
        ) : null}
        <TextShimmerRoot class={SLOTS.label()}>
          {local.children ?? <StatusLine words={local.label ?? ""} />}
        </TextShimmerRoot>
        {local.children === undefined ? (
          <ChainOfThoughtDuration milliseconds={local.duration} format={local.formatDuration ?? secondsOf} />
        ) : null}
        <DisclosureIndicator class={SLOTS.indicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** Props of the part under the line that opens and folds. */
interface ChainOfThoughtContentProps {
  /** What the line hides, usually `ChainOfThought.Steps`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The part under the line that opens and folds. */
const ChainOfThoughtContent = (props: ChainOfThoughtContentProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children"]);
  return (
    <DisclosureContent class={SLOTS.content()} data-slot="chain-of-thought-content">
      <DisclosureBody class={composeSlotClassName(SLOTS.body, local.class)}>{local.children}</DisclosureBody>
    </DisclosureContent>
  );
};

/** Props of the list of steps: the attributes of a `div`, a class and the steps. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The steps in a list, or more content under the words of one step. */
  children?: Content;
};

/** The list of steps, one `ChainOfThought.Step` for each thing the agent did. */
const ChainOfThoughtSteps = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      role="list"
      data-slot="chain-of-thought-steps"
      {...rest}
      class={composeSlotClassName(SLOTS.steps, local.class)}
    >
      {local.children}
    </div>
  );
};

/** How far a step is: done, going on now, not begun, or failed. */
type ChainOfThoughtStepStatus = "complete" | "active" | "pending" | "error";

const MARKS: Record<ChainOfThoughtStepStatus, RunMarkStatus> = {
  complete: "done",
  active: "running",
  pending: "pending",
  error: "failed",
};

/** Props of one step: its words, its mark and how far it is. */
interface ChainOfThoughtStepProps extends DivProps {
  /** What the agent does in this step: "Searched the map". */
  label?: Content;
  /** A small line below it that may change: "Searching", then "12 found". */
  detail?: string;
  /** How far the step is, which draws the mark before it. It may change at any time. @default "complete" */
  status?: ChainOfThoughtStepStatus;
  /** Lucide icon in the ring, in place of the sign of the status. */
  icon?: IconNode;
}

/** One thing the agent did or will do: a mark for its status, its words, and content of yours under them. */
const ChainOfThoughtStep = (props: ChainOfThoughtStepProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "detail", "icon", "label", "status"]);
  /** How far the step is, `complete` unless the app says otherwise. */
  const status = (): ChainOfThoughtStepStatus => local.status ?? "complete";
  return (
    <div
      role="listitem"
      data-slot="chain-of-thought-step"
      {...rest}
      class={composeSlotClassName(SLOTS.step, local.class)}
      data-status={status()}
    >
      <span class={SLOTS.stepMarker()} aria-hidden="true" data-own={local.icon ? "" : undefined}>
        <RunMark status={MARKS[status()]} />
        {local.icon ? <Icon icon={local.icon} size={14} class={SLOTS.stepIcon()} /> : null}
      </span>
      <div class={SLOTS.stepBody()}>
        {local.label != null ? <div class={SLOTS.stepLabel()}>{local.label}</div> : null}
        {local.detail !== undefined ? <CountLine class={SLOTS.stepDetail()} words={local.detail} /> : null}
        {local.children != null ? <div class={SLOTS.stepContent()}>{local.children}</div> : null}
      </div>
    </div>
  );
};

export {
  ChainOfThoughtRoot,
  ChainOfThoughtTrigger,
  ChainOfThoughtContent,
  ChainOfThoughtSteps,
  ChainOfThoughtStep,
};
export type {
  ChainOfThoughtRootProps,
  ChainOfThoughtTriggerProps,
  ChainOfThoughtContentProps,
  DivProps as ChainOfThoughtStepsProps,
  ChainOfThoughtStepProps,
  ChainOfThoughtStepStatus,
};
