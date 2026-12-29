import { computed, untrack } from "@rivetjs/reactivity";
import { bindRef, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRule } from "./context.ts";
import type { RuleSlot } from "./root-props.ts";

const SLOTS = ruleSentenceVariants();

/** What can be picked for an open slot: one of its options, or its `noneText`. */
export interface RuleChoice {
  /** What the slot becomes, `null` for nothing. */
  value: string | null;
  /** How it is said in the list. */
  text: string;
}

/** What a function in `Option` gets to draw one option. */
export interface RuleOptionState {
  /** The option, as `Options` hands it over. */
  option: () => RuleChoice;
  /** How it is said in the list. */
  text: () => string;
  /** Whether the slot has this value. */
  isSelected: () => boolean;
  /** Does what a press on it does. */
  choose: () => void;
  /** Its words, as we draw them. They fly into the sentence. */
  defaultChildren: () => Content;
}

/** Props of `RuleSentence.Options`, what an open slot shows. */
export interface RuleSentenceOptionsProps extends ElementProps<"div"> {
  /** What stands for one option. A slot with a `control` shows that instead. @default an Option for each */
  children?: (option: () => RuleChoice) => Content;
}

/** The open slot, as the app gave it. Tracked. */
const useOpenSlot = (): (() => RuleSlot | undefined) => {
  const { shownSlot, slotOf } = useRule("RuleSentence.Options");
  return () => slotOf(shownSlot() ?? "");
};

/** What an open slot can be: a listbox, or the `control` of the slot. Nothing while no slot is open. */
export const RuleSentenceOptions = (props: RuleSentenceOptionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { listId, shownSlot } = useRule("RuleSentence.Options");
  const own = untrack(() => local.children);
  const slot = useOpenSlot();
  const hasList = computed(() => !!slot()?.options);
  /** What can be picked. A slot that may be empty has one more option while it has a value. */
  const choices = (): RuleChoice[] => {
    const { noneText, options = [], value = null } = slot() ?? {};
    const none = noneText !== undefined && value !== null ? [{ text: noneText, value: null }] : [];
    return [...options, ...none];
  };
  return (
    <>
      {hasList() ? (
        <div
          role="listbox"
          aria-label={slot()?.label}
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.options, local.class)}
          data-rule-options={shownSlot() ?? undefined}
          id={listId}
        >
          <For each={choices()} by={(choice) => choice.value}>
            {(choice) => (own ? own(choice) : <RuleSentenceOption option={choice()} />)}
          </For>
        </div>
      ) : (
        <ControlPlace {...props} />
      )}
    </>
  );
};

/** The control of the app, for a slot without options. */
const ControlPlace = (props: RuleSentenceOptionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { close, listId, rule, shownSlot, slotOf } = useRule("RuleSentence.Options");
  const slot = useOpenSlot();
  const hasControl = computed(() => !!slot() && !slot()!.options);
  /** Once for every slot that opens. What it reads itself changes in place. */
  const control = (): Content => {
    const id = shownSlot();
    if (id === null) return null;
    return untrack(() =>
      slotOf(id)?.control?.({
        value: () => rule.valueOf(id),
        change: (value) => rule.change(id, value),
        close: () => close(id),
      }),
    );
  };
  return (
    <>
      {hasControl() ? (
        <div
          role="group"
          aria-label={slot()?.label}
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.control, local.class)}
          data-rule-options={shownSlot() ?? undefined}
          id={listId}
        >
          {control()}
        </div>
      ) : null}
    </>
  );
};

/** Props of `RuleSentence.Option`, one option of the open slot. */
export interface RuleSentenceOptionProps extends ElementProps<"div"> {
  /** One of the open slot, as `Options` hands it over. */
  option: RuleChoice;
  /** No buttons or links: it is one option of a list. @default its text */
  children?: PartChildren<RuleOptionState>;
}

/** One option. Its name and what typing finds are its `text`, whatever is drawn. */
export const RuleSentenceOption = (props: RuleSentenceOptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "option", "ref"]);
  const { choose, rule, shownSlot } = useRule("RuleSentence.Option");
  const element = createRef<HTMLDivElement>();
  const state: RuleOptionState = {
    option: () => local.option,
    text: () => local.option.text,
    isSelected: () => local.option.value === rule.valueOf(shownSlot() ?? ""),
    choose() {
      const own = untrack(element);
      if (own) choose(own);
    },
    defaultChildren: () => <span data-rule-option-text="">{local.option.text}</span>,
  };
  return (
    <div
      role="option"
      dir="auto"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      aria-label={local.children === undefined ? undefined : local.option.text}
      aria-selected={state.isSelected()}
      class={composeSlotClassName(SLOTS.option, local.class)}
      data-rule-option=""
      data-text={local.option.text}
      data-value={local.option.value ?? undefined}
      tabIndex={-1}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.choose();
      }}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </div>
  );
};
