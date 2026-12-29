import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { RotateCw, Snowflake } from "lucide";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import type { PaymentCardState } from "./context.ts";

const SLOTS = paymentCardVariants();

/** The props of the row of buttons under the card. */
export interface PaymentCardActionsProps extends ElementProps<"div"> {
  /** What stands in the row. @default TurnButton, and FreezeButton when the card can be frozen */
  children?: PartChildren<PaymentCardState>;
}

/** The buttons under the card. */
export const PaymentCardActions = (props: PaymentCardActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { card, isFreezable } = useCard("PaymentCard.Actions");
  return (
    <div
      data-slot="payment-card-actions"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.actions, local.class)}
    >
      {local.children === undefined ? (
        <>
          <PaymentCardTurnButton />
          {isFreezable ? <PaymentCardFreezeButton /> : null}
        </>
      ) : (
        renderChildren(local.children, card)
      )}
    </div>
  );
};

/** The props of a button under the card. */
export interface PaymentCardButtonProps extends Omit<ElementProps<"button">, "name" | "value"> {
  /** In place of the icon and the word. */
  children?: PartChildren<PaymentCardState>;
}

/** Turns the card to its details, and back again. */
export const PaymentCardTurnButton = (props: PaymentCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { card, words } = useCard("PaymentCard.TurnButton");
  return (
    <button
      type="button"
      data-slot="payment-card-turn"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.action, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) card.turn();
      }}
    >
      {local.children === undefined ? (
        <span class={SLOTS.actionLabel()} data-one={words("details")} data-other={words("front")}>
          <Icon icon={RotateCw} class={SLOTS.actionIcon()} />
          <span class={SLOTS.actionText()} data-card-turn-text="">
            {untrack(() => words(card.isBack() ? "front" : "details"))}
          </span>
        </span>
      ) : (
        renderChildren(local.children, card)
      )}
    </button>
  );
};

/** Freezes the card, or lets it work again. It waits for the app. */
export const PaymentCardFreezeButton = (props: PaymentCardButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { card, wasFrozen, words } = useCard("PaymentCard.FreezeButton");
  return (
    <button
      type="button"
      data-slot="payment-card-freeze"
      {...rest}
      ref={local.ref}
      aria-busy={card.isBusy() ? "true" : undefined}
      class={composeSlotClassName(SLOTS.action, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) card.freeze();
      }}
    >
      {local.children === undefined ? (
        <span
          class={SLOTS.actionLabel()}
          data-one={words(wasFrozen ? "unfreeze" : "freeze")}
          data-other={words(wasFrozen ? "freeze" : "unfreeze")}
        >
          <Icon icon={Snowflake} class={SLOTS.actionIcon()} />
          <span class={SLOTS.actionText()} data-card-freeze-text="">
            {untrack(() => words(card.isFrozen() ? "unfreeze" : "freeze"))}
          </span>
        </span>
      ) : (
        renderChildren(local.children, card)
      )}
    </button>
  );
};
