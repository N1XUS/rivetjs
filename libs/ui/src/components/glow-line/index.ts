import { GlowLineRoot } from "./glow-line.tsx";
import type { GlowLineRootProps } from "./glow-line.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const GlowLine = Object.assign(GlowLineRoot, {
  Root: GlowLineRoot,
});

export type GlowLine = {
  Props: GlowLineRootProps;
  RootProps: GlowLineRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { GlowLineRoot } from "./glow-line.tsx";
export type { GlowLineRootProps, GlowLineRootProps as GlowLineProps } from "./glow-line.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { glowLineVariants } from "../../../styles/src/components/glow-line/index.ts";

export type { GlowLineVariants } from "../../../styles/src/components/glow-line/index.ts";
