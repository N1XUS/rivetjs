// Ported from HeroUI v3.2.6 packages/react/src/components/header/header.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Header as HeaderPrimitive } from "@rivetjs/cdk/header";
import type { HeaderProps as HeaderPrimitiveProps } from "@rivetjs/cdk/header";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { headerVariants } from "../../../styles/src/components/header/index.ts";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

/** Props of the heading above a section of a list or a menu. */
interface HeaderRootProps extends HeaderPrimitiveProps {}

/** The small heading above a section of a list or a menu, which also names the section. */
const HeaderRoot = (props: HeaderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** Our class and the one of the app, which may be a function. */
  const classOf = (): string | ((values: never) => string) => headerVariants({ class: local.class });
  const cls = hasLiveProp(local, ["class"]) ? (values: unknown) => renderClass(classOf(), values) : classOf();

  return (
    <HeaderPrimitive class={cls as string} data-slot="header" {...rest}>
      {local.children}
    </HeaderPrimitive>
  );
};

export { HeaderRoot };

export type { HeaderRootProps };
