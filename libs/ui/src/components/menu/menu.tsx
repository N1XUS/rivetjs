// Ported from HeroUI v3.2.6 packages/react/src/components/menu/menu.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Menu as MenuPrimitive } from "@rivetjs/cdk/menu";
import type { MenuProps as MenuPrimitiveProps, MenuRenderProps } from "@rivetjs/cdk/menu";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { MenuVariants } from "../../../styles/src/components/menu/index.ts";
import { menuVariants } from "../../../styles/src/components/menu/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** Props of the list of actions. */
interface MenuRootProps<T extends object = object> extends MenuPrimitiveProps<T>, MenuVariants {}

/**
 * A list of actions that people pick by pointer, arrow keys or typing. For one behind a button take
 * `Dropdown`.
 */
function MenuRoot<T extends object = object>(props: MenuRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as MenuRootProps<object>, ["class"]);
  /** Our class and the one of the app, which may depend on the state of the menu. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, menuVariants()) as string | ((v: MenuRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: MenuRenderProps) => renderClass(classOf(), values)
    : classOf();

  return <MenuPrimitive class={cls as never} data-slot="menu" {...(rest as MenuPrimitiveProps<object>)} />;
}

export { MenuRoot };

export type { MenuRootProps };
