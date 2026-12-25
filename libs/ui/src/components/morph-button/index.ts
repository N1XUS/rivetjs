import { MorphButtonClose, MorphButtonItem, MorphButtonRoot } from "./morph-button.tsx";
import type { MorphButtonCloseProps, MorphButtonItemProps, MorphButtonRootProps } from "./morph-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const MorphButton = Object.assign(MorphButtonRoot, {
  Root: MorphButtonRoot,
  Item: MorphButtonItem,
  Close: MorphButtonClose,
});

export type MorphButton = {
  Props: MorphButtonRootProps;
  RootProps: MorphButtonRootProps;
  ItemProps: MorphButtonItemProps;
  CloseProps: MorphButtonCloseProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { MorphButtonRoot, MorphButtonItem, MorphButtonClose } from "./morph-button.tsx";
export type {
  MorphButtonRootProps,
  MorphButtonRootProps as MorphButtonProps,
  MorphButtonItemProps,
  MorphButtonCloseProps,
  MorphButtonStatus,
} from "./morph-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";

export type { MorphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
