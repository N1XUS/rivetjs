import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { SwitchRoot } from "../switch/switch.tsx";
import type { SwitchRootProps } from "../switch/switch.tsx";
import { useRule } from "./context.ts";
import type { RuleSentenceState } from "./context.ts";

const SLOTS = ruleSentenceVariants();

/** Props of `RuleSentence.Header`, the line above the sentence. */
export interface RuleSentenceHeaderProps extends ElementProps<"div"> {
  /** What stands in the line. @default Name with `name`, Switch with `onEnabledChange` */
  children?: PartChildren<RuleSentenceState>;
}

/** The line above the sentence. */
export const RuleSentenceHeader = (props: RuleSentenceHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { hasSwitch, name, rule } = useRule("RuleSentence.Header");
  return (
    <div {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.head, local.class)}>
      {local.children === undefined ? (
        <>
          {name() ? <RuleSentenceName /> : null}
          {hasSwitch() ? <RuleSentenceSwitch /> : null}
        </>
      ) : (
        renderChildren(local.children, rule)
      )}
    </div>
  );
};

/** Props of `RuleSentence.Name`, the name of the rule. */
export interface RuleSentenceNameProps extends ElementProps<"span"> {
  /** What stands in its place. @default `name` of the root */
  children?: PartChildren<RuleSentenceState>;
}

/** The name of the rule, as it is seen. */
export const RuleSentenceName = (props: RuleSentenceNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { name, rule } = useRule("RuleSentence.Name");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.name, local.class)}>
      {local.children === undefined ? name() : renderChildren(local.children, rule)}
    </span>
  );
};

/** A [Switch](/components/switch/): its props, its children. It asks `onEnabledChange`. */
export type RuleSentenceSwitchProps = Omit<SwitchRootProps, "defaultSelected" | "isSelected">;

/** Switches the rule on and off. */
export const RuleSentenceSwitch = (props: RuleSentenceSwitchProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["onChange"]);
  const { label, name, rule } = useRule("RuleSentence.Switch");
  return (
    <SwitchRoot
      aria-label={name() ?? label("enabled")}
      {...rest}
      isSelected={rule.isEnabled()}
      onChange={(next) => {
        local.onChange?.(next);
        rule.setEnabled(next);
      }}
    />
  );
};
