import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useSwap } from "./context.ts";
import type { ButtonProps, DivProps } from "./props.ts";

const SLOTS = currencySwapVariants();

/** Props of the group of currencies to choose from. */
export interface CurrencySwapPicksProps extends DivProps {
  /** Picks of yours, in your order. @default a Pick for each of `currencies` */
  children?: Content;
}

/** Holds the buttons for the currency that is received. */
export const CurrencySwapPicks = (props: CurrencySwapPicksProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { currencies, label } = useSwap("CurrencySwap.Picks");
  return (
    <div
      aria-label={label("currencies")}
      role="group"
      data-slot="currency-swap-picks"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.picks, local.class)}
    >
      {local.children ?? (
        <>
          {(currencies() ?? []).map((currency) => (
            <CurrencySwapPick currency={currency} />
          ))}
        </>
      )}
    </div>
  );
};

/** Props of a button that chooses one currency. */
export interface CurrencySwapPickProps extends ButtonProps {
  /** The currency that is received after a press. */
  currency: string;
  /** What stands on the button. @default the code */
  children?: Content;
}

/** Chooses what is received. A press on the currency that is paid turns the sides around. */
export const CurrencySwapPick = (props: CurrencySwapPickProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "currency", "disabled", "onClick", "ref"]);
  const { controller, isDisabled, nameOf, swap } = useSwap("CurrencySwap.Pick");
  return (
    <button
      type="button"
      aria-label={nameOf(local.currency)}
      data-slot="currency-swap-pick"
      {...rest}
      ref={local.ref}
      aria-pressed={untrack(() => swap.value().to === local.currency) ? "true" : "false"}
      class={composeSlotClassName(SLOTS.pick, local.class)}
      data-currency-pick={local.currency}
      disabled={isDisabled() || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.pick(local.currency);
      }}
    >
      {local.children ?? local.currency}
    </button>
  );
};
