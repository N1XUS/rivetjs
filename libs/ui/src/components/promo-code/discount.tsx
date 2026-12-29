import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { usePromoContext } from "./context.ts";

const SLOTS = promoCodeVariants();

/** What a function child of `Discount` can read and do. */
export interface PromoDiscountState {
  /** The label of the answer, or the code without one. */
  name: () => string;
  /** What it takes off, formatted; empty when the answer has no amount. */
  off: () => string;
  /** Takes the code away, for a button of yours. */
  remove: () => void;
  /** Draws our own parts: `DiscountName` and `DiscountAmount`. */
  defaultChildren: () => Content;
}

const PromoDiscountContext = createContext<PromoDiscountState | null>(null);

/** Gives a part the discount, and names the part when it stands outside the row. */
const useDiscount = (part: string): PromoDiscountState => {
  const discount = useContext(PromoDiscountContext);
  if (!discount) throw new Error(`${part} outside PromoCode.Discount`);
  return discount;
};

/** Props of the discount row in the bill. */
export interface PromoCodeDiscountProps extends ElementProps<"div"> {
  /** A function gets the discount, for a button of yours beside the name. @default DiscountName and DiscountAmount */
  children?: Content | ((discount: PromoDiscountState) => Content);
}

/** The row in the bill that is there while a code is accepted. */
export const PromoCodeDiscount = (props: PromoCodeDiscountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { answer, code, money, remove } = usePromoContext("PromoCode.Discount");

  let last = { name: "", off: "" };
  /** Reads name and amount, and remembers them for a row that is fading out. */
  const readDiscount = (): typeof last => {
    const given = answer();
    if (given?.status !== "accepted") return last;
    const off = given.amount === undefined ? "" : money(-given.amount);
    return (last = { name: given.label ?? code(), off });
  };

  const state: PromoDiscountState = {
    name: () => readDiscount().name,
    off: () => readDiscount().off,
    remove,
    defaultChildren: () => (
      <>
        <PromoCodeDiscountName />
        <PromoCodeDiscountAmount />
      </>
    ),
  };
  return (
    <div
      data-slot="promo-code-discount"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-discount=""
      data-promo-discount=""
      hidden={untrack(() => answer()?.status !== "accepted")}
    >
      <Provider token={PromoDiscountContext} value={state}>
        {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
      </Provider>
    </div>
  );
};

/** Props of the name in the discount row. */
export interface PromoCodeDiscountNameProps extends PartProps<"dt"> {
  /** A name of yours for the discount. @default the label of the answer, or the code */
  children?: Content;
}

/** Names the discount: the label of the answer, or the code. */
export const PromoCodeDiscountName = (props: PromoCodeDiscountNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { name } = useDiscount("PromoCode.DiscountName");
  const isOwn = local.children !== undefined;
  return (
    <dt
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.label, local.class)}
      data-promo-name={isOwn ? undefined : ""}
    >
      {isOwn ? local.children : untrack(name)}
    </dt>
  );
};

/** Props of the amount in the discount row, which takes no children. */
export interface PromoCodeDiscountAmountProps extends ElementProps<"dd"> {}

/** Takes no children, its digits roll. For a text of yours read `off()` in the function child of `Discount`. */
export const PromoCodeDiscountAmount = (props: PromoCodeDiscountAmountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { off } = useDiscount("PromoCode.DiscountAmount");
  return (
    <dd {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.amount, local.class)}>
      <span data-promo-off="">{untrack(off)}</span>
    </dd>
  );
};
