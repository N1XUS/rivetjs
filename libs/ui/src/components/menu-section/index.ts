// Ported from HeroUI v3.2.6 packages/react/src/components/menu-section/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { MenuSectionRoot } from "./menu-section.tsx";
import type { MenuSectionRootProps } from "./menu-section.tsx";

/** A group of items in a `Menu` under a heading of its own. */
export const MenuSection = MenuSectionRoot;

/** The props of the part by name, such as `MenuSection["Props"]`. */
export type MenuSection = {
  Props: MenuSectionRootProps;
};

export { MenuSectionRoot };

export type { MenuSectionRootProps, MenuSectionRootProps as MenuSectionProps } from "./menu-section.tsx";

export { menuSectionVariants } from "../../../styles/src/components/menu-section/index.ts";

export type { MenuSectionVariants } from "../../../styles/src/components/menu-section/index.ts";
