// Ported from HeroUI v3.2.6 packages/react/src/components/spinner/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { SpinnerRootSpanProps } from "./spinner.tsx";
import { SpinnerRoot } from "./spinner.tsx";

/** A turning arc that says something is loading and nobody knows how long. */
export const Spinner = Object.assign(SpinnerRoot, {
  Root: SpinnerRoot,
});

/** The props of all parts by name, such as `Spinner["RootProps"]`. */
export type Spinner = {
  Props: SpinnerRootSpanProps;
  RootProps: SpinnerRootSpanProps;
};

export { SpinnerRoot };

export type { SpinnerRootProps, SpinnerRootProps as SpinnerProps } from "./spinner.tsx";

export { spinnerVariants } from "../../../styles/src/components/spinner/index.ts";

export type { SpinnerVariants } from "../../../styles/src/components/spinner/index.ts";
