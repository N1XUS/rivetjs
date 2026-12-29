import { ItemMorphClose, ItemMorphRoot } from "./item-morph.tsx";
import type { ItemMorphCloseProps, ItemMorphRootProps } from "./item-morph.tsx";

/** A list item that grows into a panel when it is held, and shrinks back when that closes. */
export const ItemMorph = Object.assign(ItemMorphRoot, {
  Root: ItemMorphRoot,
  Close: ItemMorphClose,
});

/** The props of all parts by name, such as `ItemMorph["CloseProps"]`. */
export type ItemMorph = {
  Props: ItemMorphRootProps;
  RootProps: ItemMorphRootProps;
  CloseProps: ItemMorphCloseProps;
};

export {
  ItemMorphRoot,
  ItemMorphClose,
  ItemMorphContext,
  useItemMorph,
  useItemMorphPanel,
} from "./item-morph.tsx";
export type {
  ItemMorphRootProps,
  ItemMorphRootProps as ItemMorphProps,
  ItemMorphCloseProps,
  UseItemMorphPanelReturn,
} from "./item-morph.tsx";
export {
  itemMorphProps,
  openItemMorph,
  closeItemMorph,
  isItemMorphOpen,
  ITEM_MORPH_THRESHOLD,
} from "@rivetjs/cdk/morph/item";
export type {
  ItemMorphOptions,
  ItemMorphTrigger,
  ItemMorph as ItemMorphState,
} from "@rivetjs/cdk/morph/item";

export { itemMorphVariants } from "../../../styles/src/components/item-morph/index.ts";

export type { ItemMorphVariants } from "../../../styles/src/components/item-morph/index.ts";
