import { CashflowLineRoot } from "./cashflow-line.tsx";
import type { CashflowLineRootProps } from "./cashflow-line.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CashflowLine = Object.assign(CashflowLineRoot, {
  Root: CashflowLineRoot,
});

export type CashflowLine = {
  Props: CashflowLineRootProps;
  RootProps: CashflowLineRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { CashflowLineRoot } from "./cashflow-line.tsx";
export type { CashflowItem, CashflowLineLabels, CashflowLineRootProps, CashflowLineRootProps as CashflowLineProps } from "./cashflow-line.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";

export type { CashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
