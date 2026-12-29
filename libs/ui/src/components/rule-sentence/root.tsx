import { focusRuleOptions } from "@rivetjs/cdk/rule-sentence";
import { resumedId } from "@rivetjs/cdk/id";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { createRuleBehavior } from "./behavior.ts";
import { RuleSentenceContext } from "./context.ts";
import type { RuleSentenceContextValue, RuleSentenceState } from "./context.ts";
import { RuleSentenceFooter } from "./footer.tsx";
import { RuleSentenceHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { RuleLabel } from "./labels.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { RuleRun, RuleSentenceRootProps } from "./root-props.ts";
import { RuleSentenceSentence } from "./sentence.tsx";
import { createRuleTryOut } from "./try-out.ts";
import { createRuleValues } from "./values.ts";

const SLOTS = ruleSentenceVariants();
const NO_RUNS: readonly RuleRun[] = [];

/** An automation as a sentence one can read. Its colored words are pickers, and all of it can be tried out. */
export const RuleSentenceRoot = (props: RuleSentenceRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const root = createRef<HTMLDivElement>();
  const listId = resumedId();
  /** One of the words: from the app, or ours. */
  const label: RuleLabel = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  const values = createRuleValues(local);

  /** The slot that should be open. What is on the page follows it. */
  const wanted = signal<string | null>(null);
  /** The sentence as it should be on the page. */
  const frame = () => ({ pieces: values.pieces(), open: wanted() });
  const shown = signal(untrack(frame));
  const behavior = createRuleBehavior({ root, wanted, change: values.change });
  const { halt, isTrying, run, said } = createRuleTryOut(local, {
    behavior,
    closeSlot: () => wanted.set(null),
    label,
  });

  /** The line below the sentence. */
  const status = (): string => {
    const words = said()?.text;
    if (words !== undefined) return words;
    if (values.isUnanswered()) return label("unsaved");
    return values.isEnabled() ? (local.next ?? "") : label("off");
  };
  /** Opens a slot, or closes the open one. */
  const open = (id: string | null): void => {
    halt();
    behavior.attach();
    wanted.set(id);
  };

  clientEffect(
    () => {
      const next = frame();
      const old = untrack(shown);
      const isOther = next.open !== old.open;
      if (!isOther && JSON.stringify(next.pieces) === JSON.stringify(old.pieces)) return;
      const attached = behavior.attach();
      if (!attached) return;
      untrack(() => attached.update(() => shown.set(next)));
      if (isOther && next.open !== null) queueMicrotask(() => focusRuleOptions(untrack(root)!));
    },
    { when: "interaction" },
  );
  onCleanup(behavior.destroy);

  const rule: RuleSentenceState = {
    valueOf: values.valueOf,
    textOf: values.textOf,
    sentence: values.sentence,
    openSlot: wanted,
    open,
    change: values.change,
    isEnabled: values.isEnabled,
    setEnabled(next) {
      untrack(() => {
        halt();
        values.askEnabled(next);
      });
    },
    asked: values.asked,
    isUnanswered: values.isUnanswered,
    isTrying,
    tryOut: run,
    stop: halt,
    status,
    isBad: () => (said() ? !!said()!.isBad : values.isUnanswered()),
  };
  const isOwnLayout = untrack(() => local.children !== undefined);
  const context: RuleSentenceContextValue = {
    rule,
    label,
    name: () => local.name,
    hasSwitch: computed(() => local.onEnabledChange !== undefined),
    hasTry: computed(() => local.onTry !== undefined),
    runs: () => local.runs ?? NO_RUNS,
    pieces: () => shown().pieces,
    slotOf: values.slotOf,
    shownSlot: computed(() => shown().open),
    listId,
    press: (id) => open(untrack(wanted) === id ? null : id),
    choose: (option) => behavior.attach()?.choose(option),
    close: behavior.close,
    isOwnLayout,
  };
  const hasHeader = computed(() => !!local.name || context.hasSwitch());
  const hasFooter = computed(() => context.hasTry() || local.next !== undefined);
  /** Our parts, or a layout of the app. Called inside the Provider. */
  const content = (): Content =>
    isOwnLayout ? (
      <>
        {renderChildren(local.children, rule)}
        <span role="status" class={SLOTS.whole()}>
          {status()}
        </span>
      </>
    ) : (
      <>
        {hasHeader() ? <RuleSentenceHeader /> : null}
        <RuleSentenceSentence />
        {hasFooter() ? <RuleSentenceFooter /> : null}
      </>
    );

  return (
    <div
      role="group"
      aria-label={local.name}
      data-slot="rule-sentence"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={values.isEnabled() ? undefined : "true"}
      data-open={shown().open === null ? undefined : ""}
      data-rule-sentence=""
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) behavior.attach()?.key(event);
      }}
    >
      <Provider token={RuleSentenceContext} value={context}>
        {content()}
      </Provider>
    </div>
  );
};
