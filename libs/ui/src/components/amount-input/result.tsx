import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useLayoutPart } from "./context.ts";
import type { DivProps } from "./props.ts";

const SLOTS = amountInputVariants();

/** What a function child of `Result` can read and do. */
export interface AmountResultState {
  /** What was sent, formatted with its currency. */
  amount: () => string;
  /** What is left, formatted; `undefined` when you gave no balance. */
  balance: () => string | undefined;
  /** Closes the result, ready for the next amount. */
  close: () => void;
}

/** Props of the words under the sent amount. */
export interface AmountInputResultProps extends DivProps {
  /** Under the sent amount: a receipt, a button for the next thing. What stands side by side here comes one after the other. @default the words and the balance */
  children?: Content | ((state: AmountResultState) => Content);
}

/** Put it before `Submit`, anywhere in the root: it has a place of its own. */
export const AmountInputResult = (props: AmountInputResultProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { balance, balanceText, close, label, sent, state } = useLayoutPart("AmountInput.Result");
  const isOwn = local.children !== undefined;
  const result: AmountResultState = { amount: sent, balance: balanceText, close };
  return (
    <div
      aria-hidden={isOwn ? undefined : "true"}
      data-slot="amount-input-result"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.result, local.class)}
      data-amount-result=""
      data-own={isOwn ? "" : undefined}
      inert={isOwn && state() !== "sent" ? true : undefined}
    >
      {isOwn ? (
        renderChildren(local.children, result)
      ) : (
        <>
          <p class={SLOTS.title()}>{label("sent")}</p>
          {balance() !== undefined ? (
            <p class={SLOTS.line()}>
              {label("balance")} <span class={SLOTS.money()} data-amount-left="" />
            </p>
          ) : null}
        </>
      )}
    </div>
  );
};
