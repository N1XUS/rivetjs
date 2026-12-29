import { GlowLineRoot } from "./glow-line.tsx";
import type { GlowLineRootProps } from "./glow-line.tsx";

/**
 * A bright line with a soft halo on the bottom edge of a box, behind its content, for short work or a voice.
 */
export const GlowLine = Object.assign(GlowLineRoot, {
  Root: GlowLineRoot,
});

/** The props of the component by name, such as `GlowLine["RootProps"]`. */
export type GlowLine = {
  Props: GlowLineRootProps;
  RootProps: GlowLineRootProps;
};

export { GlowLineRoot } from "./glow-line.tsx";
export type { GlowLineRootProps, GlowLineRootProps as GlowLineProps } from "./glow-line.tsx";

export { glowLineVariants } from "../../../styles/src/components/glow-line/index.ts";

export type { GlowLineVariants } from "../../../styles/src/components/glow-line/index.ts";
