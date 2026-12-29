import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Nfc } from "lucide";

import { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import type { PaymentCardState } from "./context.ts";
import { PaymentCardDetail } from "./detail.tsx";

const SLOTS = paymentCardVariants();

/** The props of one side of the card. */
export interface PaymentCardFaceProps extends ElementProps<"div"> {
  /** Over the picture, from top to bottom. Buttons and links in it do not turn the card. */
  children?: PartChildren<PaymentCardState>;
  /** In place of the picture. @default Art */
  art?: Content;
}

/** The side with the name and the end of the number. */
export const PaymentCardFront = (props: PaymentCardFaceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["art", "children", "class", "ref"]);
  const { card, expiry, label } = useCard("PaymentCard.Front");
  return (
    <div
      data-slot="payment-card-front"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.face, local.class)}
      data-card-face="front"
    >
      {local.art === undefined ? <FaceArt /> : <FaceArt>{local.art}</FaceArt>}
      <div class={SLOTS.content()}>
        {local.children === undefined ? (
          <>
            <div class={SLOTS.row()}>
              <span class={SLOTS.title()}>{label()}</span>
              <Icon aria-hidden="true" icon={Nfc} size={24} />
            </div>
            <div class={SLOTS.row()}>
              <PaymentCardNumber />
              <span class={SLOTS.small()}>{expiry()}</span>
            </div>
          </>
        ) : (
          renderChildren(local.children, card)
        )}
      </div>
    </div>
  );
};

/** The side with the details, which are there only while it is seen. */
export const PaymentCardBack = (props: PaymentCardFaceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["art", "children", "class", "ref"]);
  const { card } = useCard("PaymentCard.Back");
  return (
    <div
      data-slot="payment-card-back"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.face, local.class)}
      data-card-face="back"
    >
      {local.art === undefined ? <FaceArt /> : <FaceArt>{local.art}</FaceArt>}
      <span class={SLOTS.strip()} />
      <div class={SLOTS.content()}>
        {local.children === undefined ? (
          <>
            <PaymentCardDetail field="number" />
            <div class={SLOTS.foot()}>
              <PaymentCardDetail field="holder" />
              <PaymentCardDetail field="expiry" />
              <PaymentCardDetail field="code" />
            </div>
          </>
        ) : (
          renderChildren(local.children, card)
        )}
      </div>
    </div>
  );
};

/** The props of the picture. */
interface FaceArtProps {
  /** The picture of the app, in place of ours. */
  children?: Content;
}

/** What lies under the words of both sides: the picture, a shade that keeps the words readable, and the frost. */
const FaceArt = (props: FaceArtProps): JSX.Element => (
  <>
    {props.children ?? <PaymentCardArt />}
    <span class={SLOTS.scrim()} />
    <span class={SLOTS.frost()} data-card-frost="" />
  </>
);

/** The props of what is printed on the card. `children` replaces the picture of `art`. */
export interface PaymentCardArtProps extends PartProps<"span"> {}

/** What is printed under the words, for `art` of `Front` and `Back`. It loses its color under the frost. */
export const PaymentCardArt = (props: PaymentCardArtProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { art } = useCard("PaymentCard.Art");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.art, local.class)}>
      {local.children ??
        (art() ? <img alt="" class={SLOTS.picture()} draggable={false} src={art()} /> : null)}
    </span>
  );
};

/** The props of the number on the front. `children` replaces the last four digits. */
export interface PaymentCardNumberProps extends PartProps<"span"> {}

/** The number as it stands on the front. */
export const PaymentCardNumber = (props: PaymentCardNumberProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { last4 } = useCard("PaymentCard.Number");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.number, local.class)}>
      {local.children ?? <>•••• {last4()}</>}
    </span>
  );
};
