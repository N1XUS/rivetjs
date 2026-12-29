import { swapText } from "@rivetjs/cdk/text-transition";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { PaymentCardActions } from "./actions.tsx";
import { createCardModel } from "./card-model.tsx";
import type { PaymentCardOwnProps } from "./card-props.ts";
import { PaymentCardCard } from "./card.tsx";
import { PaymentCardContext, useCard } from "./context.ts";
import { PaymentCardNote } from "./note.tsx";

const SLOTS = paymentCardVariants();

/** What an app passes to `PaymentCard`: what is printed on it, and what it asks the app for. */
export interface PaymentCardRootProps extends ElementProps<"div">, PaymentCardOwnProps {
  /** The layout, from the parts. @default Card, Note and Actions */
  children?: Content;
}

/** A bank card that is thrown round, tells its details when the app hands them over, and freezes. */
export const PaymentCardRoot = (props: PaymentCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "art",
    "children",
    "class",
    "codeLength",
    "defaultFrozen",
    "expiry",
    "groups",
    "holder",
    "isFrozen",
    "isSilent",
    "label",
    "labels",
    "last4",
    "note",
    "onFreezeChange",
    "onReveal",
    "onRevealChange",
    "onTurn",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const { attach, context, destroy, find } = createCardModel(local, root);
  const { card, note, words } = context;

  /** Lets the card show whether it is frozen. Attaches the behavior first, so that a page nobody touches runs nothing. */
  const showFrost = (): void => {
    const isFrozen = card.isFrozen();
    attach()?.freeze(isFrozen);
  };
  /** Changes a word on one of our buttons, if it is there. */
  const showWord = (name: "turn-text" | "freeze-text", text: string): void => {
    const label = find(name);
    if (label) swapText(label, text, { animation: "letters" });
  };
  /** Changes the line under the card, if it is ours. */
  const showNote = (): void => {
    const text = note();
    const line = find("line");
    if (line) swapText(line, text);
  };
  clientEffect(showFrost, { when: "interaction" });
  clientEffect(showNote, { when: "interaction" });
  clientEffect(() => showWord("turn-text", words(card.isBack() ? "front" : "details")), {
    when: "interaction",
  });
  clientEffect(() => showWord("freeze-text", words(card.isFrozen() ? "unfreeze" : "freeze")), {
    when: "interaction",
  });
  onCleanup(destroy);

  return (
    <div
      data-slot="payment-card"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={paymentCardVariants().base({ class: local.class })}
      data-art={local.art ? "true" : undefined}
      data-frozen={card.isFrozen() ? "true" : undefined}
      data-payment-card=""
      data-reveal={card.reveal()}
      data-turned={card.isBack() ? "true" : undefined}
    >
      <Provider token={PaymentCardContext} value={context}>
        {local.children === undefined ? (
          <>
            <PaymentCardCard />
            <PaymentCardNote />
            <PaymentCardStatus />
            <PaymentCardActions />
          </>
        ) : (
          <>
            {local.children}
            <PaymentCardStatus />
          </>
        )}
      </Provider>
    </div>
  );
};

/** Says the messages to a screen reader. Always on the page, also in a layout of the app. */
const PaymentCardStatus = (): JSX.Element => {
  const { said } = useCard("PaymentCard");
  return (
    <span class={SLOTS.hidden()} data-slot="payment-card-status" role="status">
      {said()}
    </span>
  );
};
