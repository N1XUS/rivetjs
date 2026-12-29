import { SidebarPage as PagePrimitive, SidebarPages as PagesPrimitive } from "@rivetjs/cdk/sidebar/pages";
import type {
  SidebarPageProps as PagePrimitiveProps,
  SidebarPagesProps as PagesPrimitiveProps,
} from "@rivetjs/cdk/sidebar/pages";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = sidebarVariants();

/** Props of a stack of menus of which one is seen. */
export interface SidebarPagesProps extends Omit<PagesPrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Several menus in one place: a row of the first opens the next one, which slides in. */
export const SidebarPages = (props: SidebarPagesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <PagesPrimitive
      {...(rest as PagesPrimitiveProps)}
      class={composeSlotClassName(SLOTS.pages, local.class)}
    />
  );
};

/** Props of one menu in the stack. */
export interface SidebarPageProps extends Omit<PagePrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** One menu in the stack, named by its `value`. */
export const SidebarPage = (props: SidebarPageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <PagePrimitive {...(rest as PagePrimitiveProps)} class={composeSlotClassName(SLOTS.page, local.class)} />
  );
};
