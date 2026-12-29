// Ported from HeroUI v3.2.6 packages/react/src/components/disclosure-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DisclosureGroupRoot } from "./disclosure-group.tsx";
import type { DisclosureGroupRootProps } from "./disclosure-group.tsx";

/** Several `Disclosure`s that belong together, of which one is open at a time. */
export const DisclosureGroup = Object.assign(DisclosureGroupRoot, {
  Root: DisclosureGroupRoot,
});

/** The props of the group by name, such as `DisclosureGroup["Props"]`. */
export type DisclosureGroup = {
  Props: DisclosureGroupRootProps;
  RootProps: DisclosureGroupRootProps;
};

export { DisclosureGroupRoot };

export type {
  DisclosureGroupRootProps,
  DisclosureGroupRootProps as DisclosureGroupProps,
} from "./disclosure-group.tsx";

export { disclosureGroupVariants } from "../../../styles/src/components/disclosure-group/index.ts";

export type { DisclosureGroupVariants } from "../../../styles/src/components/disclosure-group/index.ts";

export { useDisclosureGroupNavigation } from "./use-disclosure-group-navigation.tsx";

export type {
  UseDisclosureGroupNavigationProps,
  UseDisclosureGroupNavigationReturn,
} from "./use-disclosure-group-navigation.tsx";
