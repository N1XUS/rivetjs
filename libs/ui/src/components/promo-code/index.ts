import { PromoCodeApply, PromoCodeEnd, PromoCodeRemove } from "./buttons.tsx";
import type { PromoCodeApplyProps, PromoCodeEndProps, PromoCodeRemoveProps } from "./buttons.tsx";
import { PromoCodeDiscount, PromoCodeDiscountAmount, PromoCodeDiscountName } from "./discount.tsx";
import type {
  PromoCodeDiscountAmountProps,
  PromoCodeDiscountNameProps,
  PromoCodeDiscountProps,
} from "./discount.tsx";
import { PromoCodeField, PromoCodeIcon, PromoCodeInput, PromoCodeInvite, PromoCodePill } from "./field.tsx";
import type {
  PromoCodeFieldProps,
  PromoCodeIconProps,
  PromoCodeInputProps,
  PromoCodeInviteProps,
  PromoCodePillProps,
} from "./field.tsx";
import { PromoCodeNote } from "./note.tsx";
import type { PromoCodeNoteProps } from "./note.tsx";
import { PromoCodeOffer } from "./offer.tsx";
import type { PromoCodeOfferProps } from "./offer.tsx";
import { PromoCodeRoot } from "./root.tsx";
import type { PromoCodeRootProps } from "./root.tsx";
import { PromoCodeLine, PromoCodeSummary } from "./summary.tsx";
import type { PromoCodeLineProps, PromoCodeSummaryProps } from "./summary.tsx";

/** A promo code that is typed, checked and accepted in one pill. */
export const PromoCode = Object.assign(PromoCodeRoot, {
  Root: PromoCodeRoot,
  Field: PromoCodeField,
  Pill: PromoCodePill,
  Icon: PromoCodeIcon,
  Invite: PromoCodeInvite,
  Input: PromoCodeInput,
  End: PromoCodeEnd,
  Apply: PromoCodeApply,
  Remove: PromoCodeRemove,
  Note: PromoCodeNote,
  Offer: PromoCodeOffer,
  Summary: PromoCodeSummary,
  Line: PromoCodeLine,
  Discount: PromoCodeDiscount,
  DiscountName: PromoCodeDiscountName,
  DiscountAmount: PromoCodeDiscountAmount,
});

/** The props of all parts by name, such as `PromoCode["RootProps"]`. */
export type PromoCode = {
  Props: PromoCodeRootProps;
  RootProps: PromoCodeRootProps;
  FieldProps: PromoCodeFieldProps;
  PillProps: PromoCodePillProps;
  IconProps: PromoCodeIconProps;
  InviteProps: PromoCodeInviteProps;
  InputProps: PromoCodeInputProps;
  EndProps: PromoCodeEndProps;
  ApplyProps: PromoCodeApplyProps;
  RemoveProps: PromoCodeRemoveProps;
  NoteProps: PromoCodeNoteProps;
  OfferProps: PromoCodeOfferProps;
  SummaryProps: PromoCodeSummaryProps;
  LineProps: PromoCodeLineProps;
  DiscountProps: PromoCodeDiscountProps;
  DiscountNameProps: PromoCodeDiscountNameProps;
  DiscountAmountProps: PromoCodeDiscountAmountProps;
};

export type { PromoAnswer, PromoNoteKind, PromoState } from "@rivetjs/cdk/promo-code";
export { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
export type { PromoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
export * from "./buttons.tsx";
export { usePromoCode } from "./context.ts";
export type { PromoCodeControls } from "./context.ts";
export * from "./discount.tsx";
export * from "./field.tsx";
export type { PromoCodeLabels } from "./labels.ts";
export * from "./note.tsx";
export * from "./offer.tsx";
export * from "./root.tsx";
export type { PromoCodeRootProps as PromoCodeProps } from "./root.tsx";
export * from "./summary.tsx";
