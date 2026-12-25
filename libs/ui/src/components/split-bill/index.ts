import { SplitBillRoot } from "./split-bill.tsx";
import type { SplitBillRootProps } from "./split-bill.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SplitBill = Object.assign(SplitBillRoot, {
  Root: SplitBillRoot,
});

export type SplitBill = {
  Props: SplitBillRootProps;
  RootProps: SplitBillRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SplitBillRoot } from "./split-bill.tsx";
export type { SplitBillLabels, SplitBillPerson, SplitBillRootProps, SplitBillRootProps as SplitBillProps, SplitBillValue } from "./split-bill.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";

export type { SplitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
