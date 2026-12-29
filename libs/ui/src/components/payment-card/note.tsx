import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import type { PaymentCardState } from "./context.ts";

const SLOTS = paymentCardVariants();

/** The props of the line under the card. */
export interface PaymentCardNoteProps extends ElementProps<"p"> {
  /** In place of `note` and of the messages: they are still said to a screen reader, and stand in `message()`. */
  children?: PartChildren<PaymentCardState>;
}

/** The line under the card: the note of the app, that the card is frozen, or a message for a moment. */
export const PaymentCardNote = (props: PaymentCardNoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { card, note } = useCard("PaymentCard.Note");
  const isOurs = local.children === undefined;
  return (
    <p
      aria-hidden={isOurs && card.message() ? "true" : undefined}
      data-slot="payment-card-note"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.note, local.class)}
    >
      {isOurs ? (
        <span class={SLOTS.noteText()} data-card-line="">
          {untrack(note)}
        </span>
      ) : (
        renderChildren(local.children, card)
      )}
    </p>
  );
};
