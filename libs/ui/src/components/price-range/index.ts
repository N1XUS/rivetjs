import { PriceRangeAction, PriceRangeCount } from "./action.tsx";
import type { PriceRangeActionProps, PriceRangeCountProps } from "./action.tsx";
import {
  PriceRangeClearButton,
  PriceRangeField,
  PriceRangeFields,
  PriceRangeInput,
  PriceRangeSymbol,
} from "./fields.tsx";
import type {
  PriceRangeClearButtonProps,
  PriceRangeFieldProps,
  PriceRangeFieldsProps,
  PriceRangeInputProps,
  PriceRangeSymbolProps,
} from "./fields.tsx";
import { PriceRangeGraph } from "./graph.tsx";
import type { PriceRangeGraphProps } from "./graph.tsx";
import { PriceRangeRoot } from "./root.tsx";
import type { PriceRangeRootProps } from "./root.tsx";

/** A price filter that shows how many products there are at each price. */
export const PriceRange = Object.assign(PriceRangeRoot, {
  Root: PriceRangeRoot,
  Fields: PriceRangeFields,
  Field: PriceRangeField,
  Symbol: PriceRangeSymbol,
  Input: PriceRangeInput,
  ClearButton: PriceRangeClearButton,
  Graph: PriceRangeGraph,
  Action: PriceRangeAction,
  Count: PriceRangeCount,
});

/** The props of all parts by name, such as `PriceRange["RootProps"]`. */
export type PriceRange = {
  Props: PriceRangeRootProps;
  RootProps: PriceRangeRootProps;
  FieldsProps: PriceRangeFieldsProps;
  FieldProps: PriceRangeFieldProps;
  SymbolProps: PriceRangeSymbolProps;
  InputProps: PriceRangeInputProps;
  ClearButtonProps: PriceRangeClearButtonProps;
  GraphProps: PriceRangeGraphProps;
  ActionProps: PriceRangeActionProps;
  CountProps: PriceRangeCountProps;
};

export type { PriceForm, PriceRangeValue } from "@rivetjs/cdk/price-range";
export { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
export type { PriceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
export * from "./action.tsx";
export { usePriceRange } from "./context.ts";
export type { PriceRangeEnd, PriceRangeState } from "./context.ts";
export * from "./fields.tsx";
export * from "./graph.tsx";
export type { PriceRangeLabels } from "./labels.ts";
export * from "./root.tsx";
export type { PriceRangeRootProps as PriceRangeProps } from "./root.tsx";
