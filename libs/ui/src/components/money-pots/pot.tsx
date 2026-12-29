import { untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { usePots } from "./context.ts";
import { PotContext } from "./pot-context.ts";
import type { MoneyPotState, PotContextValue } from "./pot-context.ts";
import { MoneyPotsPotAmount, MoneyPotsPotGoal, MoneyPotsPotName } from "./pot-texts.tsx";
import type { MoneyPot } from "./pots-props.ts";
import { MoneyPotsTank } from "./tank.tsx";

const SLOTS = moneyPotsVariants();

/** The props of one pot. */
export interface MoneyPotsPotProps extends ElementProps<"button"> {
  /** Which one it is, from the function child of `Pots`. */
  pot: MoneyPot;
  /** It is a button, so no buttons, links or fields in it. @default Tank, PotName, PotAmount and PotGoal */
  children?: PartChildren<MoneyPotState>;
}

/** A glass of water with its words. Without a `Tank` in it, drops leave from its middle. */
export const MoneyPotsPot = (props: MoneyPotsPotProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "disabled",
    "onClick",
    "onPointerDown",
    "pot",
    "ref",
  ]);
  const { amount, attach, choose, describe, held, isDisabled, isWaiting, money, total } =
    usePots("MoneyPots.Pot");
  const { id } = untrack(() => local.pot);
  /** Tells whether the goal is reached. */
  const isDone = (): boolean => local.pot.goal !== undefined && amount(id) >= local.pot.goal;
  const context: PotContextValue = {
    pot: () => local.pot,
    id,
    name: () => local.pot.name,
    amount: () => money(amount(id)),
    value: () => amount(id),
    goal: () => (local.pot.goal === undefined ? undefined : money(local.pot.goal)),
    share: () => Math.min(1, amount(id) / (local.pot.goal ?? total() ?? 1) || 0),
    isDone,
    isWaiting: () => isWaiting(id),
    isHeld: () => held() === id,
    choose: () => choose(id),
    defaultChildren: () => (
      <>
        <MoneyPotsTank />
        <MoneyPotsPotName />
        <MoneyPotsPotAmount />
        <MoneyPotsPotGoal />
      </>
    ),
  };
  return (
    <button
      type="button"
      data-slot="money-pots-pot"
      {...rest}
      ref={local.ref}
      aria-label={describe(local.pot)}
      aria-pressed="false"
      class={composeSlotClassName(SLOTS.pot, local.class)}
      data-done={isDone() ? "" : undefined}
      data-pot={id}
      disabled={isDisabled() || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) attach()?.press(event);
      }}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        attach()?.press(event);
      }}
    >
      <Provider token={PotContext} value={context}>
        {local.children === undefined ? context.defaultChildren() : renderChildren(local.children, context)}
      </Provider>
    </button>
  );
};
