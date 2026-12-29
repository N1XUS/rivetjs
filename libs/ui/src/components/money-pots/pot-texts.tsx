import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { usePots } from "./context.ts";
import { usePot } from "./pot-context.ts";

const SLOTS = moneyPotsVariants();

/** The props of the name. `children` replaces it. */
export interface MoneyPotsPotNameProps extends PartProps<"span"> {
  /** Stands beside the name once the goal is reached. `null`: nothing. @default a check */
  icon?: Content;
}

/** The name of a pot, with a check once the goal is reached. */
export const MoneyPotsPotName = (props: MoneyPotsPotNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "icon", "ref"]);
  const { name } = usePot("MoneyPots.PotName");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.name, local.class)}>
      <span class={SLOTS.word()}>{local.children ?? name()}</span>
      {local.icon !== null && (
        <span class={SLOTS.check()}>{local.icon === undefined ? <Icon icon={Check} /> : local.icon}</span>
      )}
    </span>
  );
};

/**
 * The props of the amount. The pots write its digits: it takes no children. For a text of yours read `amount()` in the function child of
 * `Pot`.
 */
export interface MoneyPotsPotAmountProps extends ElementProps<"span"> {}

/** What is in a pot. The digits roll when it changes. */
export const MoneyPotsPotAmount = (props: MoneyPotsPotAmountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { amount } = usePot("MoneyPots.PotAmount");
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.amount, local.class)}
      data-pot-amount=""
    >
      {untrack(amount)}
    </span>
  );
};

/** The props of the goal. `children` replaces `labels.goal`. */
export interface MoneyPotsPotGoalProps extends PartProps<"span"> {}

/** What a pot should hold. Empty without a goal. */
export const MoneyPotsPotGoal = (props: MoneyPotsPotGoalProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { words } = usePots("MoneyPots.PotGoal");
  const { goal } = usePot("MoneyPots.PotGoal");
  /** Writes the goal with its words, nothing without one. */
  const text = (): string => {
    const now = goal();
    return now === undefined ? "" : words("goal")(now);
  };
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.of, local.class)}>
      {local.children ?? text()}
    </span>
  );
};
