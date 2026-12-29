import { formatMoney } from "@rivetjs/cdk/money";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { CurrencySwapAmount } from "./amount.tsx";
import { useSwap } from "./context.ts";
import type { Role } from "./context.ts";
import { CurrencySwapCurrency } from "./currency.tsx";
import type { DivProps, SpanProps } from "./props.ts";
import { faces, SideContext } from "./side-context.ts";
import type { CurrencySideState, SideContextValue } from "./side-context.ts";
import { CurrencySwapTurn } from "./turn.tsx";

const SLOTS = currencySwapVariants();

/** Props of the box around both sides. */
export interface CurrencySwapSidesProps extends DivProps {
  /**
   * A `Side` for what is paid, then one for what is received: the page has the order that people see. Elements of yours go into a side, or
   * stand outside of `Sides`.
   *
   * @default both sides and the button between them
   */
  children?: Content;
}

/** Holds both sides, which change places in it. */
export const CurrencySwapSides = (props: CurrencySwapSidesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { connectSides, startSides } = useSwap("CurrencySwap.Sides");
  startSides();
  return (
    <div
      data-slot="currency-swap-sides"
      {...rest}
      ref={(element) => {
        bindRef(element, local.ref as never);
        connectSides();
      }}
      class={composeSlotClassName(SLOTS.sides, local.class)}
      data-currency-sides=""
    >
      {local.children ?? (
        <>
          <CurrencySwapSide role="pay" />
          <CurrencySwapTurn />
          <CurrencySwapSide role="get" />
        </>
      )}
    </div>
  );
};

/** Props of one side with its currency and amount. */
export interface CurrencySwapSideProps extends Omit<DivProps, "children" | "role"> {
  /** What it is at the start. The two change with every swap: `role()` in the function child follows. */
  role: Role;
  /** Pieces of ours or yours. A function gets what the side has. @default SideLabel, Currency, Amount */
  children?: Content | ((state: CurrencySideState) => Content);
}

/** One side: an amount in its currency, which travels as a whole. */
export const CurrencySwapSide = (props: CurrencySwapSideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "role", "style"]);
  const { locale, swap, view } = useSwap("CurrencySwap.Side");
  const element = createRef<HTMLDivElement>();
  const firstRole = untrack(() => local.role);
  const otherRole: Role = firstRole === "pay" ? "get" : "pay";
  /** What the side is now, after all swaps. */
  const role = (): Role => (view()?.isTurned ? otherRole : firstRole);
  /** The currency on this side, which the value knows by its role. */
  const currency = (): string => swap.value()[role() === "pay" ? "from" : "to"];
  /** The amount on this side, given or worked out. */
  const amount = (): number => (role() === "pay" ? swap.value().amount : swap.received());
  const state: SideContextValue["state"] = {
    role,
    currency,
    amount,
    text: () => formatMoney(amount(), { currency: currency(), locale: locale(), isPlain: true }),
    setAmount: (next) => swap.setAmount(next, untrack(role)),
    pick: (next) => swap.pick(next, untrack(role)),
  };
  const first = untrack(() => ({ currency: currency(), length: state.text().length }));
  return (
    <div
      data-slot="currency-swap-side"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.side, local.class)}
      data-currency-side={first.currency}
      data-role={firstRole}
      style={{
        ...keptStyle(element(), { "--currency-swap-length": String(first.length) }),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <Provider token={SideContext} value={{ state, onFace: (change) => void faces.set(element()!, change) }}>
        {local.children === undefined ? (
          <SideFace />
        ) : (
          renderChildren(local.children, {
            ...state,
            defaultChildren: () => <SideFace />,
          } satisfies CurrencySideState)
        )}
      </Provider>
    </div>
  );
};

/** Draws the pieces of a side when the app has none. */
const SideFace = (): JSX.Element => (
  <>
    <CurrencySwapSideLabel />
    <CurrencySwapCurrency />
    <CurrencySwapAmount />
  </>
);

/** Props of the words over an amount. */
export interface CurrencySwapSideLabelProps extends SpanProps {
  /** Words of yours for this side. @default `labels.pay` or `labels.get` */
  children?: Content;
}

/** Says whether this side is paid or received. CSS shows one of both. */
export const CurrencySwapSideLabel = (props: CurrencySwapSideLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label } = useSwap("CurrencySwap.SideLabel");
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.label, local.class)}>
      {local.children ?? (
        <>
          <span data-for="pay">{label("pay")}</span>
          <span data-for="get">{label("get")}</span>
        </>
      )}
    </span>
  );
};
