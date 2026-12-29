// Ported from HeroUI v3.2.6 packages/react/src/components/surface/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { SurfaceRootDivProps } from "./surface.tsx";
import { SurfaceRoot } from "./surface.tsx";

/** A plain area with a ground, on which other components stand. */
export const Surface = Object.assign(SurfaceRoot, {
  Root: SurfaceRoot,
});

/** The props of all parts by name, such as `Surface["RootProps"]`. */
export type Surface = {
  Props: SurfaceRootDivProps;
  RootProps: SurfaceRootDivProps;
};

export { SurfaceRoot } from "./surface.tsx";

export type { SurfaceRootProps, SurfaceRootProps as SurfaceProps } from "./surface.tsx";

export { SurfaceContext } from "./surface.tsx";

export { surfaceVariants } from "../../../styles/src/components/surface/index.ts";

export type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
