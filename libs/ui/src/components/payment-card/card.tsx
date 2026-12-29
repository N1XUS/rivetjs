import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import { PaymentCardBack, PaymentCardFront } from "./face.tsx";

const SLOTS = paymentCardVariants();

/** The props of the card itself. `children` replaces `Front` and `Back`. */
export interface PaymentCardCardProps extends PartProps<"div"> {}

/** The card itself: a press or a throw turns it. */
export const PaymentCardCard = (props: PaymentCardCardProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "onPointerDown", "ref"]);
  const { label, pressStage, wake, wasFrozen } = useCard("PaymentCard.Card");
  return (
    <div
      aria-label={label()}
      data-slot="payment-card-stage"
      role="group"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.stage, local.class)}
      data-card-stage=""
      onClick={(event) => {
        if (appFirst(local.onClick, event)) pressStage(event);
      }}
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) pressStage(event);
      }}
    >
      <div class={SLOTS.body()} data-card-body="">
        {local.children ?? (
          <>
            <PaymentCardFront />
            <PaymentCardBack />
          </>
        )}
      </div>
      {wasFrozen ? <PaymentCardSight onSeen={() => wake()} /> : null}
    </div>
  );
};

/** The props of the invisible mark. */
interface SightProps {
  /** The card has come into view. */
  onSeen: () => void;
}

/** Tells when the card can be seen: a card that came frozen gets its frost then, without a touch. */
const PaymentCardSight = (props: SightProps): JSX.Element => {
  const mark = createRef<HTMLSpanElement>();
  clientEffect(() => props.onSeen(), { when: "visible" });
  return <span ref={mark} aria-hidden="true" class={SLOTS.sight()} />;
};
