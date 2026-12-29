import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { usePots } from "./context.ts";

const SLOTS = moneyPotsVariants();

/** The props of the sizes of a drop. */
export interface MoneyPotsDropsProps extends ElementProps<"div"> {
  /** One size: usually a `Drop`. @default Drop */
  children?: (amount: () => number) => Content;
}

/** The sizes of a drop to choose from. */
export const MoneyPotsDrops = (props: MoneyPotsDropsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { sizes, words } = usePots("MoneyPots.Drops");
  return (
    <div
      aria-label={words("drops")}
      data-slot="money-pots-drops"
      role="group"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.drops, local.class)}
    >
      <For each={sizes()} by={(amount) => amount}>
        {(amount) => (local.children ? local.children(amount) : <MoneyPotsDrop amount={amount()} />)}
      </For>
    </div>
  );
};

/** The props of one size. `children` replaces the amount on the button. */
export interface MoneyPotsDropProps extends PartProps<"button"> {
  /** How much a drop takes after a press on it, in the smallest unit. */
  amount: number;
}

/** A button: from now on a drop is this big. */
export const MoneyPotsDrop = (props: MoneyPotsDropProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["amount", "children", "class", "disabled", "onClick", "ref"]);
  const { isDisabled, money, setSize, size } = usePots("MoneyPots.Drop");
  return (
    <button
      type="button"
      data-slot="money-pots-size"
      {...rest}
      ref={local.ref}
      aria-pressed={size() === local.amount ? "true" : "false"}
      class={composeSlotClassName(SLOTS.size, local.class)}
      disabled={isDisabled() || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) setSize(local.amount);
      }}
    >
      {local.children ?? money(local.amount)}
    </button>
  );
};
