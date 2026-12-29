import { SelectGridCheck, SelectGridHeading, SelectGridItem, SelectGridMedia } from "./item.tsx";
import { SelectGridRoot } from "./root.tsx";
import type {
  SelectGridCheckProps,
  SelectGridHeadingProps,
  SelectGridItemProps,
  SelectGridMediaProps,
} from "./item.tsx";
import type { SelectGridRootProps } from "./root.tsx";

/** A grid of pictures that are selected by sweeping over them and resized by pinching. */
export const SelectGrid = Object.assign(SelectGridRoot, {
  Root: SelectGridRoot,
  Item: SelectGridItem,
  Media: SelectGridMedia,
  Check: SelectGridCheck,
  Heading: SelectGridHeading,
});

/** The props of all parts by name, such as `SelectGrid["ItemProps"]`. */
export type SelectGrid = {
  Props: SelectGridRootProps;
  RootProps: SelectGridRootProps;
  ItemProps: SelectGridItemProps;
  MediaProps: SelectGridMediaProps;
  CheckProps: SelectGridCheckProps;
  HeadingProps: SelectGridHeadingProps;
};

export { SelectGridRoot } from "./root.tsx";
export { SelectGridItem, SelectGridMedia, SelectGridCheck, SelectGridHeading } from "./item.tsx";
export { useSelectGrid } from "./context.ts";
export type { SelectGridRootProps, SelectGridRootProps as SelectGridProps } from "./root.tsx";
export type {
  SelectGridItemProps,
  SelectGridMediaProps,
  SelectGridCheckProps,
  SelectGridHeadingProps,
} from "./item.tsx";
export type { SelectGridState, SelectGridItemState } from "./context.ts";

export { selectGridVariants } from "../../../styles/src/components/select-grid/index.ts";

export type { SelectGridVariants } from "../../../styles/src/components/select-grid/index.ts";
