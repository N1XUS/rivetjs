import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { usePots } from "./context.ts";
import { MoneyPotsPot } from "./pot.tsx";
import type { MoneyPot } from "./pots-props.ts";

const SLOTS = moneyPotsVariants();

/** The props of the row of glasses. */
export interface MoneyPotsPotsProps extends ElementProps<"div"> {
  /** One pot: usually a `Pot`. @default Pot */
  children?: (pot: () => MoneyPot) => Content;
}

/** All glasses in one row. */
export const MoneyPotsPots = (props: MoneyPotsPotsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { pots, words } = usePots("MoneyPots.Pots");
  return (
    <div
      aria-label={words("pots")}
      data-slot="money-pots-pots"
      role="group"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.pots, local.class)}
    >
      <For each={pots()} by={(pot) => pot.id}>
        {(pot) => (local.children ? local.children(pot) : <MoneyPotsPot pot={pot()} />)}
      </For>
    </div>
  );
};
