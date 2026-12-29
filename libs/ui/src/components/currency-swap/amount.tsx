import { amountText, decimalSign } from "@rivetjs/cdk/money";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useSwap } from "./context.ts";
import type { SpanProps } from "./props.ts";
import { useSide } from "./side-context.ts";

const SLOTS = currencySwapVariants();

/** The number and the field over it. The swap writes both: no children. */
export interface CurrencySwapAmountProps extends Omit<SpanProps, "children"> {}

/** Shows the amount of its side, and lets people type another one. */
export const CurrencySwapAmount = (props: CurrencySwapAmountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { controller, fieldLabel, isDisabled, locale } = useSwap("CurrencySwap.Amount");
  const { state } = useSide("CurrencySwap.Amount");
  const first = untrack(() => ({
    text: state.text(),
    typed: amountText(state.amount(), state.currency()).replace(".", decimalSign(locale())),
    label: fieldLabel(state.currency(), state.role()),
  }));
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.figure, local.class)}
      data-currency-figure=""
    >
      <span aria-hidden="true" class={SLOTS.amount()} data-currency-text="" data-slot="currency-swap-amount">
        {first.text}
      </span>
      <input
        type="text"
        aria-label={first.label}
        autoComplete="off"
        class={SLOTS.field()}
        data-currency-field=""
        data-slot="currency-swap-field"
        disabled={isDisabled()}
        inputMode="decimal"
        value={first.typed}
        onBlur={(event) => controller()?.edit(event)}
        onFocus={(event) => controller()?.edit(event)}
        onInput={(event) => controller()?.edit(event)}
      />
    </span>
  );
};
