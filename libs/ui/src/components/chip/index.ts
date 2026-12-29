// Ported from HeroUI v3.2.6 packages/react/src/components/chip/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ChipLabelSpanProps, ChipRootSpanProps } from "./chip.tsx";
import { ChipLabel, ChipRoot } from "./chip.tsx";

/** A small rounded label for a status, a category or a filter. */
export const Chip = Object.assign(ChipRoot, {
  Label: ChipLabel,
  Root: ChipRoot,
});

/** The props of all parts by name, such as `Chip["LabelProps"]`. */
export type Chip = {
  LabelProps: ChipLabelSpanProps;
  Props: ChipRootSpanProps;
  RootProps: ChipRootSpanProps;
};

export { ChipRoot, ChipLabel };

export type { ChipRootProps, ChipRootProps as ChipProps, ChipLabelProps } from "./chip.tsx";

export { chipVariants } from "../../../styles/src/components/chip/index.ts";

export type { ChipVariants } from "../../../styles/src/components/chip/index.ts";
