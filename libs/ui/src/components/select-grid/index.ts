import { SelectGridItem, SelectGridRoot } from "./select-grid.tsx";
import type { SelectGridItemProps, SelectGridRootProps } from "./select-grid.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SelectGrid = Object.assign(SelectGridRoot, {
  Root: SelectGridRoot,
  Item: SelectGridItem,
});

export type SelectGrid = {
  Props: SelectGridRootProps;
  RootProps: SelectGridRootProps;
  ItemProps: SelectGridItemProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SelectGridRoot, SelectGridItem } from "./select-grid.tsx";
export type { SelectGridRootProps, SelectGridRootProps as SelectGridProps, SelectGridItemProps } from "./select-grid.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { selectGridVariants } from "../../../styles/src/components/select-grid/index.ts";

export type { SelectGridVariants } from "../../../styles/src/components/select-grid/index.ts";
