// Ported from HeroUI v3.2.6 packages/react/src/components/menu-section/menu-section.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { MenuSection as MenuSectionPrimitive } from "@rivetjs/cdk/menu";
import type { MenuSectionProps as MenuSectionPrimitiveProps } from "@rivetjs/cdk/menu";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { menuSectionVariants } from "../../../styles/src/components/menu-section/index.ts";
import { splitLive } from "../../utils/live.tsx";

/** Props of a group of items inside a `Menu`. */
interface MenuSectionRootProps<T = object> extends MenuSectionPrimitiveProps<T> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * A group of items in a `Menu`, named by the `Header` inside of it or by `aria-label`. It can have a
 * selection of its own.
 */
const MenuSectionRoot = <T extends object = object>(props: MenuSectionRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as MenuSectionRootProps, ["children", "class"]);
  const styles = menuSectionVariants({ class: typeof local.class === "string" ? local.class : undefined });

  return (
    <MenuSectionPrimitive class={styles} {...(rest as MenuSectionPrimitiveProps)}>
      {local.children as never}
    </MenuSectionPrimitive>
  ) as JSX.Element;
};

export { MenuSectionRoot };

export type { MenuSectionRootProps };
