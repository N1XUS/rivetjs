import { PaymentCardRoot } from "./payment-card.tsx";
import type { PaymentCardRootProps } from "./payment-card.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const PaymentCard = Object.assign(PaymentCardRoot, {
  Root: PaymentCardRoot,
});

export type PaymentCard = {
  Props: PaymentCardRootProps;
  RootProps: PaymentCardRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { PaymentCardRoot } from "./payment-card.tsx";
export type { PaymentCardDetails, PaymentCardLabels, PaymentCardRootProps, PaymentCardRootProps as PaymentCardProps } from "./payment-card.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { paymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";

export type { PaymentCardVariants } from "../../../styles/src/components/payment-card/index.ts";
