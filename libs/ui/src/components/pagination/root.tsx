// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/pagination.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { DEV } from "#dev";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { PaginationAuto } from "./auto.tsx";
import { PaginationContext, slotsFor } from "./context.ts";
import type { PaginationContextValue } from "./context.ts";
import { isLongRow } from "./places.ts";
import type { PaginationAutoProps, PaginationRootNavProps, PaginationRootProps } from "./props.ts";

// @rivet-class-resolvers slotsFor

/** The way through many pages: your parts as children, or `total` alone for the whole row. */
export const PaginationRoot = <E extends keyof JSX.IntrinsicElements = "nav">(
  props: PaginationRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationRootNavProps, [
    "children",
    "class",
    "size",
    "total",
    "page",
    "defaultPage",
    "onPageChange",
    "siblings",
    "boundaries",
    "previousLabel",
    "nextLabel",
    "jumpBackLabel",
    "jumpForwardLabel",
    "isAnimated",
  ]);
  if (DEV && local.children !== undefined) DEV.shorthandIgnored("Pagination", local, ["total"]);
  const isAuto = local.children === undefined && local.total !== undefined;
  const live: PaginationContextValue = {
    inPagination: true,
    get size() {
      return local.size;
    },
  };
  const context = hasLiveProp(local, ["size"]) ? live : { inPagination: true, size: local.size };

  /** The class of the app, and ours for how the places go into the room there is: the first picture is right without a script. */
  const classOf = (): string | undefined => {
    if (!isAuto) return local.class;
    const isLong = isLongRow(local.total ?? 0, local.siblings, local.boundaries);
    return `pagination--auto${isLong ? " pagination--long" : ""}${local.class ? ` ${local.class}` : ""}`;
  };
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <dom.nav
      aria-label="pagination"
      data-pages-motion={isAuto && local.isAnimated !== false ? "" : undefined}
      data-slot="pagination"
      role="navigation"
      {...rest}
      class={composeSlotClassName(slotsFor(local.size).base, classOf())}
    >
      {isAuto ? <PaginationAuto {...(local as PaginationAutoProps)} /> : local.children}
    </dom.nav>
  );
  return (
    <Provider token={PaginationContext} value={context}>
      {content()}
    </Provider>
  );
};
