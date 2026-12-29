import { currencySymbol } from "@rivetjs/cdk/money";
import { signal, untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useSwap } from "./context.ts";
import type { SpanProps } from "./props.ts";
import { useSide } from "./side-context.ts";
import type { SideContextValue } from "./side-context.ts";

const SLOTS = currencySwapVariants();

/** Props of the currency on a side. */
export interface CurrencySwapCurrencyProps extends SpanProps {
  /** A picker of your own, that calls `pick` of the side. @default Coin and the letters */
  children?: Content;
}

/** Shows the currency of its side as a coin and three letters. */
export const CurrencySwapCurrency = (props: CurrencySwapCurrencyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { state } = useSide("CurrencySwap.Currency");
  return (
    <span
      aria-hidden={local.children === undefined ? "true" : undefined}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.currency, local.class)}
    >
      {local.children ?? (
        <>
          <CurrencySwapCoin aria-hidden={undefined} />
          <span class={SLOTS.code()} data-currency-code="">
            {untrack(state.currency)}
          </span>
        </>
      )}
    </span>
  );
};

/** What can stand on a coin: a picture, or a function that draws one for a currency. */
type CoinChildren = Content | ((currency: () => string) => Content);

/** Props of the coin that turns over with a new currency. */
export interface CurrencySwapCoinProps extends Omit<SpanProps, "children"> {
  /** What is on it: a flag. `currency()` changes while the coin stands on its edge. @default the symbol */
  children?: CoinChildren;
}

/** The coin with the symbol of the currency, or a picture of yours. */
export const CurrencySwapCoin = (props: CurrencySwapCoinProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { locale } = useSwap("CurrencySwap.Coin");
  const { onFace, state } = useSide("CurrencySwap.Coin");
  const first = untrack(state.currency);
  const isOwn = untrack(() => local.children !== undefined);
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.coin, local.class)}>
      <span class={SLOTS.symbol()} data-currency-coin="" data-currency-face={isOwn ? "" : undefined}>
        {isOwn ? (
          <CoinFace first={first} onFace={onFace} children={local.children} />
        ) : (
          currencySymbol({ currency: first, locale: untrack(locale) })
        )}
      </span>
    </span>
  );
};

/** Props of a picture of the app on a coin. */
interface CoinFaceProps {
  /** The currency to start with, as the server draws it. */
  first: string;
  /** Takes the way to change the picture while the coin stands on its edge. */
  onFace: SideContextValue["onFace"];
  /** The picture, or a function that draws one. */
  children: CoinChildren;
}

/** Has a signal, so it is only there for a picture of the app. */
const CoinFace = (props: CoinFaceProps): JSX.Element => {
  const face = signal(props.first);
  clientEffect(() => props.onFace((currency) => face.set(currency)), { when: "interaction" });
  return <>{renderChildren(props.children, face)}</>;
};
