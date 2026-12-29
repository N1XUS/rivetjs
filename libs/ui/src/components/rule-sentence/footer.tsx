import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Play, Square } from "lucide";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useRule } from "./context.ts";
import type { RuleSentencePartState, RuleSentenceState } from "./context.ts";

const SLOTS = ruleSentenceVariants();

/** Props of `RuleSentence.Footer`, the line below the sentence. */
export interface RuleSentenceFooterProps extends ElementProps<"div"> {
  /** What stands in the line. @default Status, and TryButton with `onTry` */
  children?: PartChildren<RuleSentenceState>;
}

/** The line below the sentence. */
export const RuleSentenceFooter = (props: RuleSentenceFooterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { hasTry, rule } = useRule("RuleSentence.Footer");
  return (
    <div {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.foot, local.class)}>
      {local.children === undefined ? (
        <>
          <RuleSentenceStatus />
          {hasTry() ? <RuleSentenceTryButton /> : null}
        </>
      ) : (
        renderChildren(local.children, rule)
      )}
    </div>
  );
};

/** Props of `RuleSentence.Status`, what the rule says about itself. */
export interface RuleSentenceStatusProps extends ElementProps<"p"> {
  /** What stands in its place. @default the words of `status()` */
  children?: PartChildren<RuleSentencePartState>;
}

/** What the rule waits for, what a try-out says, or that a change was not saved. Said to screen readers also without this part. */
export const RuleSentenceStatus = (props: RuleSentenceStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { isOwnLayout, rule } = useRule("RuleSentence.Status");
  /** The words as we draw them: they turn into the next ones. */
  const defaultChildren = (): Content => <TextSwapRoot animation="status">{rule.status()}</TextSwapRoot>;
  return (
    <p
      role={isOwnLayout ? undefined : "status"}
      dir="auto"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.status, local.class)}
      data-bad={rule.isBad() ? "" : undefined}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...rule, defaultChildren })}
    </p>
  );
};

/** Props of `RuleSentence.TryButton`, which tries the rule out. */
export interface RuleSentenceTryButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default an icon and "Try it" or "Stop" */
  children?: PartChildren<RuleSentencePartState>;
}

/** Tries the rule out with `onTry`, and stops that. */
export const RuleSentenceTryButton = (props: RuleSentenceTryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "ref"]);
  const { label, rule } = useRule("RuleSentence.TryButton");
  /** The icon and the words, which both turn while it is tried out. */
  const defaultChildren = (): Content => (
    <>
      <span aria-hidden="true" class={SLOTS.icons()} data-turned={rule.isTrying() ? "" : undefined}>
        <span data-icon="off">
          <Icon icon={Play} />
        </span>
        <span data-icon="on">
          <Icon icon={Square} />
        </span>
      </span>
      <TextSwapRoot animation="status">{rule.isTrying() ? label("stop") : label("tryOut")}</TextSwapRoot>
    </>
  );
  return (
    <button
      type="button"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.tryOut, local.class)}
      data-rule-try=""
      disabled={local.disabled || !rule.isEnabled()}
      onClick={(event) => {
        if (!appFirst(local.onClick, event)) return;
        if (untrack(rule.isTrying)) rule.stop();
        else rule.tryOut();
      }}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...rule, defaultChildren })}
    </button>
  );
};
