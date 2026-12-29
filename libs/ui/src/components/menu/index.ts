// Ported from HeroUI v3.2.6 packages/react/src/components/menu/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { MenuItem, MenuItemIndicator } from "../menu-item/index.ts";
import type { MenuItemRootProps } from "../menu-item/index.ts";
import { MenuSection } from "../menu-section/index.ts";
import type { MenuSectionRootProps } from "../menu-section/index.ts";
import { MenuRoot } from "./menu.tsx";
import type { MenuRootProps } from "./menu.tsx";

/** A list of actions, or of choices that can be ticked, that is always open. */
export const Menu = Object.assign(MenuRoot, {
  Root: MenuRoot,
  Item: MenuItem,
  ItemIndicator: MenuItemIndicator,
  Section: MenuSection,
});

/** The props of all parts by name, such as `Menu["ItemProps"]`. */
export type Menu<T extends object = object> = {
  Props: MenuRootProps<T>;
  RootProps: MenuRootProps<T>;
  ItemProps: MenuItemRootProps;
  SectionProps: MenuSectionRootProps;
};

export { MenuRoot };

export type { MenuRootProps, MenuRootProps as MenuProps } from "./menu.tsx";

export { menuVariants } from "../../../styles/src/components/menu/index.ts";

export type { MenuVariants } from "../../../styles/src/components/menu/index.ts";
