import { PriceRangeAction, PriceRangeFields, PriceRangeGraph, PriceRangeRoot } from "./price-range.tsx";
import type { PriceRangeActionProps, PriceRangeFieldsProps, PriceRangeGraphProps, PriceRangeRootProps } from "./price-range.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const PriceRange = Object.assign(PriceRangeRoot, {
  Root: PriceRangeRoot,
  Fields: PriceRangeFields,
  Graph: PriceRangeGraph,
  Action: PriceRangeAction,
});

export type PriceRange = {
  Props: PriceRangeRootProps;
  RootProps: PriceRangeRootProps;
  FieldsProps: PriceRangeFieldsProps;
  GraphProps: PriceRangeGraphProps;
  ActionProps: PriceRangeActionProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { PriceRangeAction, PriceRangeFields, PriceRangeGraph, PriceRangeRoot } from "./price-range.tsx";
export type {
  PriceForm,
  PriceRangeActionProps,
  PriceRangeFieldsProps,
  PriceRangeGraphProps,
  PriceRangeLabels,
  PriceRangeRootProps,
  PriceRangeRootProps as PriceRangeProps,
  PriceRangeValue,
} from "./price-range.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";

export type { PriceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
