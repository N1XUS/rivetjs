import { computed, untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRule } from "./context.ts";
import type { RuleRun } from "./root-props.ts";

const SLOTS = ruleSentenceVariants();

/** What a function in `Run` gets to draw one run. */
export interface RuleRunState {
  /** The run, as the app gave it. */
  run: () => RuleRun;
  /** When and what, as we draw them. */
  defaultChildren: () => Content;
}

/** Props of `RuleSentence.Runs`, the list of the last runs. */
export interface RuleSentenceRunsProps extends ElementProps<"ul"> {
  /** What stands for one run. @default a Run for each */
  children?: (run: () => RuleRun) => Content;
}

/** What the rule did lately. Not there without `runs`; an open slot takes its place. */
export const RuleSentenceRuns = (props: RuleSentenceRunsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label, runs, shownSlot } = useRule("RuleSentence.Runs");
  const own = untrack(() => local.children);
  const hasRuns = computed(() => runs().length > 0);
  return (
    <>
      {hasRuns() ? (
        <ul
          aria-label={label("runs")}
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.runs, local.class)}
          data-rule-rest=""
          inert={shownSlot() !== null}
        >
          <For each={runs()} by={(run) => run}>
            {(run) => (own ? own(run) : <RuleSentenceRun run={run()} />)}
          </For>
        </ul>
      ) : null}
    </>
  );
};

/** Props of `RuleSentence.Run`, one line of the list. */
export interface RuleSentenceRunProps extends ElementProps<"li"> {
  /** The run, as `Runs` hands it over. */
  run: RuleRun;
  /** What stands in the line. @default when it was, and what came of it */
  children?: PartChildren<RuleRunState>;
}

/** One time the rule did something. */
export const RuleSentenceRun = (props: RuleSentenceRunProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "run"]);
  useRule("RuleSentence.Run");
  const state: RuleRunState = {
    run: () => local.run,
    defaultChildren: () => (
      <>
        <span class={SLOTS.runWhen()}>{local.run.when}</span>
        <span class={SLOTS.runText()}>{local.run.text}</span>
      </>
    ),
  };
  return (
    <li
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.run, local.class)}
      data-failed={local.run.isFailed ? "" : undefined}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </li>
  );
};
