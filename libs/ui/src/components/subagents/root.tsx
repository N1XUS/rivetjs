import { announce } from "@rivetjs/cdk/a11y";
import type { DisclosureProps } from "@rivetjs/cdk/disclosure";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { subagentsVariants } from "../../../styles/src/components/subagents/index.ts";
import { autoFold } from "../../utils/auto-fold.ts";
import type { RunPhase } from "../../utils/auto-fold.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import { DisclosureRoot } from "../disclosure/disclosure.tsx";
import { SubagentsContext } from "./context.ts";
import type { SubagentsContextValue } from "./context.ts";
import { SubagentsHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { SubagentsLabels } from "./labels.ts";
import { SubagentsList } from "./list.tsx";
import { subagentsStatus } from "./status.ts";
import type { Subagent, SubagentStatus } from "./status.ts";

const SLOTS = subagentsVariants();

/** The last tick is drawn and its words are read, then it folds. */
const FOLD_AFTER = 1500;
/** When the card opens and folds by itself: it stays open while a helper waits for somebody or has failed. */
const PHASES: Record<SubagentStatus, RunPhase> = {
  pending: "over",
  running: "working",
  waiting: "over",
  done: "passed",
  failed: "over",
};
/** The words of the head for each status. */
const TITLES = {
  pending: "pending",
  running: "running",
  waiting: "attention",
  done: "done",
  failed: "attention",
} as const satisfies Record<SubagentStatus, keyof SubagentsLabels>;

/** Props of the disclosure around the helpers that have another type or no place here. */
type Replaced = "class" | "children" | "title" | "isExpanded" | "render" | "id";

/** What an app says about its helpers. All of it is live. */
export interface SubagentsRootProps extends Omit<DisclosureProps, Replaced> {
  /** Id of the card in the page. */
  id?: string;
  /** The helpers, in the order of their rows. */
  agents: readonly Subagent[];
  /** Words of yours for the head. @default the label of how they stand */
  title?: string;
  /** Shows "Try again" at a helper that failed. */
  onRetry?: (agent: Subagent) => void;
  /** Open or folded: a value, an accessor or a two-way Signal. */
  isExpanded?: Given<boolean>;
  /** Whether it is open at the start. @default true */
  defaultExpanded?: boolean;
  /** Opens when they begin and folds a moment after the last one is done. @default true */
  isAutoFolding?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<SubagentsLabels>;
  /** The parts in your order, with anything of yours between them. @default Subagents.Header and Subagents.List */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Several helpers that work at the same time, in a card that folds into its head when all of them are done. */
export const SubagentsRoot = (props: SubagentsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "agents",
    "children",
    "class",
    "defaultExpanded",
    "isAutoFolding",
    "isExpanded",
    "labels",
    "onExpandedChange",
    "onRetry",
    "ref",
    "title",
  ]);
  const root = createRef<HTMLElement>();
  const own = signal(untrack(() => local.defaultExpanded ?? true));
  /** How all of them stand, in one word. */
  const status = (): SubagentStatus => subagentsStatus(local.agents);
  /** Looks up a text: the one of the app, or ours. */
  const label = <K extends keyof SubagentsLabels>(key: K): SubagentsLabels[K] =>
    local.labels?.[key] ?? DEFAULT_LABELS[key];
  /** The words of the head, written by the app or named after the status. */
  const title = (): string => local.title ?? label(TITLES[status()]);

  const fold = autoFold({
    own,
    given: () => local.isExpanded,
    onChange: (next) => local.onExpandedChange?.(next),
    phase: () => PHASES[status()],
    content: () => root()?.querySelector("[data-subagents-content]"),
    delay: FOLD_AFTER,
    isEnabled: () => local.isAutoFolding !== false,
  });
  let announced = untrack(status);
  clientEffect(
    () => {
      const next = status();
      fold.follow();
      if (next === announced) return;
      announced = next;
      // Every step of every helper would be too much to hear: only how it ended.
      if (next !== "running" && next !== "pending") announce(untrack(title));
    },
    { when: "interaction" },
  );
  onCleanup(fold.stop);

  const context: SubagentsContextValue = {
    agents: () => local.agents,
    status,
    done: () => local.agents.filter((agent) => agent.status === "done").length,
    total: () => local.agents.length,
    title,
    isExpanded: fold.isExpanded,
    label,
    retry: local.onRetry && ((agent) => local.onRetry?.(agent)),
  };
  /** The disclosure around the parts. A function: the parts in it read the context. */
  const card = () => (
    <DisclosureRoot
      data-slot="subagents"
      {...rest}
      ref={(element: HTMLDivElement | null) => {
        if (element) (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element as never, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      isExpanded={fold.isExpanded()}
      onExpandedChange={fold.toggle}
      {...({ "data-status": status } as {})}
    >
      {local.children ?? (
        <>
          <SubagentsHeader />
          <SubagentsList />
        </>
      )}
    </DisclosureRoot>
  );
  return (
    <Provider token={SubagentsContext} value={context}>
      {card()}
    </Provider>
  );
};
