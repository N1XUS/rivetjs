// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/pagination.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { PaginationContext, slotsOf } from "./context.ts";
import type {
  PaginationContentProps,
  PaginationContentUlProps,
  PaginationEllipsisProps,
  PaginationEllipsisSpanProps,
  PaginationItemLiProps,
  PaginationItemProps,
  PaginationSummaryDivProps,
  PaginationSummaryProps,
} from "./props.ts";

// @rivet-class-resolvers slotsOf

/**
 * Says in words what is shown, such as "1 to 5 of 10". Its direction comes from its own text, or a right-to-left page would mix up
 * numbers and words.
 */
export const PaginationSummary = <E extends keyof JSX.IntrinsicElements = "div">(
  props: PaginationSummaryProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationSummaryDivProps, ["children", "class"]);
  const context = useContext(PaginationContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.summary, local.class)}
      data-slot="pagination-summary"
      dir="auto"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The list of all places, from Previous to Next. */
export const PaginationContent = <E extends keyof JSX.IntrinsicElements = "ul">(
  props: PaginationContentProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationContentUlProps, ["children", "class"]);
  const context = useContext(PaginationContext);
  return (
    <dom.ul
      class={composeSlotClassName(slotsOf(context)?.content, local.class)}
      data-slot="pagination-content"
      {...rest}
    >
      {local.children}
    </dom.ul>
  );
};

/** One place in the list, for a number, a gap or an arrow. */
export const PaginationItem = <E extends keyof JSX.IntrinsicElements = "li">(
  props: PaginationItemProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationItemLiProps, ["children", "class"]);
  const context = useContext(PaginationContext);
  return (
    <dom.li
      class={composeSlotClassName(slotsOf(context)?.item, local.class)}
      data-slot="pagination-item"
      {...rest}
    >
      {local.children}
    </dom.li>
  );
};

/** The dots for pages that are left out. Screen readers do not hear them. */
export const PaginationEllipsis = <E extends keyof JSX.IntrinsicElements = "span">(
  props: PaginationEllipsisProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationEllipsisSpanProps, ["class"]);
  const context = useContext(PaginationContext);
  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.ellipsis, local.class)}
      data-slot="pagination-ellipsis"
      {...rest}
    >
      {"\u2026"}
    </dom.span>
  );
};
