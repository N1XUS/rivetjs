import { GeneratingFrameRoot } from "./generating-frame.tsx";
import type { GeneratingFrameRootProps } from "./generating-frame.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const GeneratingFrame = Object.assign(GeneratingFrameRoot, {
  Root: GeneratingFrameRoot,
});

export type GeneratingFrame = {
  Props: GeneratingFrameRootProps;
  RootProps: GeneratingFrameRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { GeneratingFrameRoot } from "./generating-frame.tsx";
export type { GeneratingFrameRootProps, GeneratingFrameRootProps as GeneratingFrameProps } from "./generating-frame.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { generatingFrameVariants } from "../../../styles/src/components/generating-frame/index.ts";

export type { GeneratingFrameVariants } from "../../../styles/src/components/generating-frame/index.ts";
