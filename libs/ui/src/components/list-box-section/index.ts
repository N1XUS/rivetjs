// Ported from HeroUI v3.2.6 packages/react/src/components/list-box-section/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ListBoxSectionRoot } from "./list-box-section.tsx";
import type { ListBoxSectionRootProps } from "./list-box-section.tsx";

/** A group of options in a `ListBox` under a heading of its own. */
export const ListBoxSection = ListBoxSectionRoot;

/** The props of the part by name, such as `ListBoxSection["Props"]`. */
export type ListBoxSection = {
  Props: ListBoxSectionRootProps;
};

export { ListBoxSectionRoot };

export type {
  ListBoxSectionRootProps,
  ListBoxSectionRootProps as ListBoxSectionProps,
} from "./list-box-section.tsx";

export { listboxSectionVariants } from "../../../styles/src/components/list-box-section/index.ts";

export type { ListBoxSectionVariants } from "../../../styles/src/components/list-box-section/index.ts";
