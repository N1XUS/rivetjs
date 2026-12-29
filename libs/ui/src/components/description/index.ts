// Ported from HeroUI v3.2.6 packages/react/src/components/description/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DescriptionRoot } from "./description.tsx";
import type { DescriptionRootProps } from "./description.tsx";

/** A line of help under a field. */
export const Description = Object.assign(DescriptionRoot, {
  Root: DescriptionRoot,
});

/** The props of the help by name, as `Description["Props"]`. */
export type Description = {
  Props: DescriptionRootProps;
  RootProps: DescriptionRootProps;
};

export { DescriptionRoot };

export type { DescriptionRootProps, DescriptionRootProps as DescriptionProps } from "./description.tsx";

export { descriptionVariants } from "../../../styles/src/components/description/index.ts";

export type { DescriptionVariants } from "../../../styles/src/components/description/index.ts";
