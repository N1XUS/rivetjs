import { PaymentCardActions, PaymentCardFreezeButton, PaymentCardTurnButton } from "./actions.tsx";
import type { PaymentCardActionsProps, PaymentCardButtonProps } from "./actions.tsx";
import { PaymentCardCard } from "./card.tsx";
import type { PaymentCardCardProps } from "./card.tsx";
import { PaymentCardDetail } from "./detail.tsx";
import type { PaymentCardDetailProps } from "./detail.tsx";
import { PaymentCardArt, PaymentCardBack, PaymentCardFront, PaymentCardNumber } from "./face.tsx";
import type { PaymentCardArtProps, PaymentCardFaceProps, PaymentCardNumberProps } from "./face.tsx";
import { PaymentCardNote } from "./note.tsx";
import type { PaymentCardNoteProps } from "./note.tsx";
import { PaymentCardRoot } from "./root.tsx";
import type { PaymentCardRootProps } from "./root.tsx";

/** A bank card with two sides that is thrown round, shows its details, and freezes. */
export const PaymentCard = Object.assign(PaymentCardRoot, {
  Root: PaymentCardRoot,
  Card: PaymentCardCard,
  Front: PaymentCardFront,
  Back: PaymentCardBack,
  Art: PaymentCardArt,
  Number: PaymentCardNumber,
  Detail: PaymentCardDetail,
  Note: PaymentCardNote,
  Actions: PaymentCardActions,
  TurnButton: PaymentCardTurnButton,
  FreezeButton: PaymentCardFreezeButton,
});

/** The props of all parts by name, such as `PaymentCard["RootProps"]`. */
export type PaymentCard = {
  Props: PaymentCardRootProps;
  RootProps: PaymentCardRootProps;
  CardProps: PaymentCardCardProps;
  FrontProps: PaymentCardFaceProps;
  BackProps: PaymentCardFaceProps;
  ArtProps: PaymentCardArtProps;
  NumberProps: PaymentCardNumberProps;
  DetailProps: PaymentCardDetailProps;
  NoteProps: PaymentCardNoteProps;
  ActionsProps: PaymentCardActionsProps;
  TurnButtonProps: PaymentCardButtonProps;
  FreezeButtonProps: PaymentCardButtonProps;
};

export { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
export type { PaymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
export { PaymentCardActions, PaymentCardFreezeButton, PaymentCardTurnButton } from "./actions.tsx";
export type {
  PaymentCardActionsProps,
  PaymentCardButtonProps as PaymentCardFreezeButtonProps,
  PaymentCardButtonProps as PaymentCardTurnButtonProps,
} from "./actions.tsx";
export type { PaymentCardDetails, PaymentCardField, PaymentCardReveal } from "./card-props.ts";
export * from "./card.tsx";
export { usePaymentCard } from "./context.ts";
export type { PaymentCardState } from "./context.ts";
export * from "./detail.tsx";
export { PaymentCardArt, PaymentCardBack, PaymentCardFront, PaymentCardNumber } from "./face.tsx";
export type {
  PaymentCardArtProps,
  PaymentCardFaceProps as PaymentCardBackProps,
  PaymentCardFaceProps as PaymentCardFrontProps,
  PaymentCardNumberProps,
} from "./face.tsx";
export type { PaymentCardLabels } from "./labels.ts";
export * from "./note.tsx";
export * from "./root.tsx";
export type { PaymentCardRootProps as PaymentCardProps } from "./root.tsx";
