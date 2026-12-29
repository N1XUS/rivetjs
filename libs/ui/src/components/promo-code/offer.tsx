import { Button } from "@rivetjs/cdk/button";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { usePromoContext } from "./context.ts";
import type { ButtonProps } from "./props.ts";

const SLOTS = promoCodeVariants();

/** What a function child of `Offer` can read. */
export interface PromoOfferState {
  /** The code this offer stands for. */
  code: () => string;
  /** Whether this code is the accepted one right now. */
  isApplied: () => boolean;
  /** Whether this code is being asked about right now. */
  isChecking: () => boolean;
}

/** Props of a button that offers a code. */
export interface PromoCodeOfferProps extends Omit<ButtonProps, "children"> {
  /** The code that is applied when somebody presses the button. */
  code: string;
  /** Words of yours, or a function that gets the state of the offer. @default `labels.offer` */
  children?: Content | ((offer: PromoOfferState) => Content);
}

/** A code nobody has to type: a press writes it into the pill and asks about it. */
export const PromoCodeOffer = (props: PromoCodeOfferProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "code", "isDisabled", "onClick"]);
  const { apply, asked, code, isDisabled, label, normalize, state } = usePromoContext("PromoCode.Offer");
  /** Tells whether another code is the one offered here. */
  const isThis = (other: string): boolean => other === normalize(local.code);
  const offer: PromoOfferState = {
    code: () => local.code,
    isApplied: () => state() === "accepted" && isThis(code()),
    isChecking: () => state() === "checking" && isThis(asked()),
  };
  return (
    <Button
      data-slot="promo-code-offer"
      {...rest}
      aria-disabled={offer.isApplied() || state() === "checking" ? "true" : undefined}
      class={composeSlotClassName(SLOTS.offer, local.class)}
      data-applied={offer.isApplied() ? "" : undefined}
      isDisabled={isDisabled() || (local.isDisabled as boolean | undefined)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) apply(local.code);
      }}
    >
      {local.children === undefined ? label("offer")(local.code) : renderChildren(local.children, offer)}
    </Button>
  );
};
