import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowDownUp } from "lucide";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useSwap } from "./context.ts";
import type { ButtonProps } from "./props.ts";

const SLOTS = currencySwapVariants();

/** Props of the button between the sides. */
export interface CurrencySwapTurnProps extends ButtonProps {
  /** An `svg` in it turns with every swap. @default two arrows */
  children?: Content;
}

/** The button between the sides, which lets them change places. */
export const CurrencySwapTurn = (props: CurrencySwapTurnProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "ref"]);
  const { controller, isDisabled, label } = useSwap("CurrencySwap.Turn");
  return (
    <button
      type="button"
      aria-label={label("swap")}
      data-slot="currency-swap-turn"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.turn, local.class)}
      data-currency-turn=""
      disabled={isDisabled() || local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.swap();
      }}
    >
      {local.children ?? <Icon icon={ArrowDownUp} />}
    </button>
  );
};
