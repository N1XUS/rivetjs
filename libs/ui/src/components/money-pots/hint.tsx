import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { usePots } from "./context.ts";

const SLOTS = moneyPotsVariants();

/** The props of the line above the pots. `children` replaces `labels.hint` and what happened last. */
export interface MoneyPotsHintProps extends PartProps<"p"> {}

/** Says what can be done, and then what happened last. */
export const MoneyPotsHint = (props: MoneyPotsHintProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { message, words } = usePots("MoneyPots.Hint");
  return (
    <p
      data-slot="money-pots-hint"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.hint, local.class)}
    >
      {local.children ?? <TextSwapRoot>{message() || words("hint")}</TextSwapRoot>}
    </p>
  );
};
