import { PromoCodeDiscount, PromoCodeField, PromoCodeLine, PromoCodeRoot, PromoCodeSummary } from "./promo-code.tsx";
import type { PromoCodeDiscountProps, PromoCodeFieldProps, PromoCodeLineProps, PromoCodeRootProps, PromoCodeSummaryProps } from "./promo-code.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const PromoCode = Object.assign(PromoCodeRoot, {
  Root: PromoCodeRoot,
  Field: PromoCodeField,
  Summary: PromoCodeSummary,
  Line: PromoCodeLine,
  Discount: PromoCodeDiscount,
});

export type PromoCode = {
  Props: PromoCodeRootProps;
  RootProps: PromoCodeRootProps;
  FieldProps: PromoCodeFieldProps;
  SummaryProps: PromoCodeSummaryProps;
  LineProps: PromoCodeLineProps;
  DiscountProps: PromoCodeDiscountProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { PromoCodeDiscount, PromoCodeField, PromoCodeLine, PromoCodeRoot, PromoCodeSummary } from "./promo-code.tsx";
export type {
  PromoAnswer,
  PromoCodeDiscountProps,
  PromoCodeFieldProps,
  PromoCodeLabels,
  PromoCodeLineProps,
  PromoCodeRootProps,
  PromoCodeRootProps as PromoCodeProps,
  PromoCodeSummaryProps,
  PromoState,
} from "./promo-code.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";

export type { PromoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
