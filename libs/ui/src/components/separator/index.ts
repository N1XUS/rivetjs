// Ported from HeroUI v3.2.6 packages/react/src/components/separator/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SeparatorRoot } from "./separator.tsx";
import type { SeparatorRootProps } from "./separator.tsx";

/** A thin line that divides two things, with a text in its middle if you like. */
export const Separator = Object.assign(SeparatorRoot, {
  Root: SeparatorRoot,
});

/** The props of all parts by name, such as `Separator["RootProps"]`. */
export type Separator = {
  Props: SeparatorRootProps;
  RootProps: SeparatorRootProps;
};

export { SeparatorRoot };

export type { SeparatorRootProps, SeparatorRootProps as SeparatorProps } from "./separator.tsx";

export { separatorVariants } from "../../../styles/src/components/separator/index.ts";

export type { SeparatorVariants } from "../../../styles/src/components/separator/index.ts";
