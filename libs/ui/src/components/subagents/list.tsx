import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { subagentsVariants } from "../../../styles/src/components/subagents/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { RunMark } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { ButtonRoot } from "../button/button.tsx";
import { DisclosureContent } from "../disclosure/disclosure.tsx";
import { useSubagentsContext } from "./context.ts";
import type { Subagent } from "./status.ts";

const SLOTS = subagentsVariants();

/** What a function child of `Subagents.List` gets for each helper. */
export interface SubagentsItemState {
  /** The helper of this row, as it stands now. */
  agent: () => Subagent;
  /** Starts this helper again, for a button of yours. */
  retry: () => void;
}

/** Props of the list with a row for each helper. */
export interface SubagentsListProps extends ElementProps<"ul"> {
  /** How one helper is drawn: `(state) => <Subagents.Item agent={state.agent()}>…</Subagents.Item>`. */
  children?: (state: SubagentsItemState) => Content;
}

/** The part that folds, with a row for each helper. */
export const SubagentsList = (props: SubagentsListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { agents, retry } = useSubagentsContext("Subagents.List");
  const draw = local.children;
  /** What the rows go by: a helper keeps its row while everything else about it changes. */
  const ids = (): string[] => agents().map((agent) => agent.id);
  return (
    <DisclosureContent {...({ "data-subagents-content": "" } as {})}>
      <ul
        data-slot="subagents-list"
        role="list"
        {...rest}
        class={composeSlotClassName(SLOTS.list, local.class)}
      >
        <For each={ids} by={(id: string) => id}>
          {(id: () => string) => {
            let last: Subagent;
            /** The helper of this row. One that just left is read once more before its row goes. */
            const agent = (): Subagent => (last = agents().find((each) => each.id === id()) ?? last);
            if (!draw) return <SubagentsItem agent={agent()} />;
            return renderChildren(draw, {
              agent,
              retry: () => retry?.(untrack(agent)),
            } satisfies SubagentsItemState);
          }}
        </For>
      </ul>
    </DisclosureContent>
  );
};

/** Props of the row of one helper. */
export interface SubagentsItemProps extends ElementProps<"li"> {
  /** The helper this row is about. */
  agent: Subagent;
  /** Content at the end of the row, such as a time or a button. JSX goes in as a function: `action={() => <span>2 min</span>}`. */
  action?: Content;
  /** Content below the words, such as links to what was found. */
  children?: Content;
}

/** One helper: its mark, its name, what it does now, and a button when it failed. */
export const SubagentsItem = (props: SubagentsItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["action", "agent", "children", "class"]);
  const { label, retry } = useSubagentsContext("Subagents.Item");
  /** Whether the button to try again is on show. */
  const hasFailed = (): boolean => local.agent.status === "failed";
  return (
    <li
      tabIndex={retry ? -1 : undefined}
      data-slot="subagents-item"
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-status={local.agent.status}
    >
      <RunMark status={local.agent.status} />
      <div class={SLOTS.body()}>
        <span class={SLOTS.name()}>{local.agent.name}</span>
        <StatusLine
          class={SLOTS.detail()}
          words={local.agent.detail ?? label("statuses")[local.agent.status]}
        />
        {local.children}
      </div>
      {retry && (
        <div class={SLOTS.retry()} data-open={hasFailed() ? "true" : undefined} inert={!hasFailed()}>
          <ButtonRoot
            size="sm"
            variant="tertiary"
            onPress={(event) => {
              // The button leaves with the new status: the focus stays at the helper.
              event.target.closest<HTMLElement>("li")?.focus({ preventScroll: true });
              retry(untrack(() => local.agent));
            }}
          >
            {label("retry")}
          </ButtonRoot>
        </div>
      )}
      {local.action}
    </li>
  );
};
