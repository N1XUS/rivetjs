import { CopyButtonRoot } from "./copy-button.tsx";
import type { CopyButtonRootProps } from "./copy-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CopyButton = Object.assign(CopyButtonRoot, {
  Root: CopyButtonRoot,
});

export type CopyButton = {
  Props: CopyButtonRootProps;
  RootProps: CopyButtonRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { CopyButtonRoot } from "./copy-button.tsx";
export type { CopyButtonLabels, CopyButtonRootProps, CopyButtonRootProps as CopyButtonProps } from "./copy-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { copyButtonVariants } from "../../../styles/src/components/copy-button/index.ts";

export type { CopyButtonVariants } from "../../../styles/src/components/copy-button/index.ts";
