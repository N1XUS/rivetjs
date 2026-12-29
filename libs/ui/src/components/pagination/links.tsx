// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/pagination.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronLeft, ChevronRight } from "lucide";

import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { stateClass } from "../../utils/state-class.tsx";
import { PaginationContext, slotsOf } from "./context.ts";
import type { PaginationContextValue } from "./context.ts";
import type {
  PaginationLinkProps,
  PaginationNextIconProps,
  PaginationNextIconSpanProps,
  PaginationNextProps,
  PaginationPreviousIconProps,
  PaginationPreviousIconSpanProps,
  PaginationPreviousProps,
} from "./props.ts";

// @rivet-class-resolvers slotsOf

/*
 * What is worked out here goes to the cdk Button as a constant: a call in the JSX would make a live prop of it, also where nothing
 * can change. What can change goes in as a function, which the Button calls again.
 */

/** `isDisabled` of the app, as a function while it can change. */
const disabledFor = (local: Pick<ButtonProps, "isDisabled">): never =>
  (hasLiveProp(local, ["isDisabled"]) ? () => !!local.isDisabled : local.isDisabled) as never;

/** The class of Previous and Next: the one of a number, and the one for words with an arrow. */
const navClass = (context: PaginationContextValue): string =>
  `${slotsOf(context)?.link() ?? ""} pagination__link--nav`.trim();

/** The button of one page. */
export const PaginationLink = (props: PaginationLinkProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isActive", "isDisabled"]);
  const context = useContext(PaginationContext);
  const cls = stateClass(local, () => slotsOf(context)?.link());
  const isDisabled = disabledFor(local);
  const isLive = hasLiveProp(local, ["isActive"]);
  /** Says to screen readers that this is the current page. */
  const currentOf = () => (local.isActive ? "page" : undefined);
  /** The mark for the css and for the motion. */
  const activeOf = () => (local.isActive ? "true" : undefined);
  const current = isLive ? currentOf : currentOf();
  const active = isLive ? activeOf : activeOf();
  return (
    <Button
      aria-current={current as never}
      class={cls}
      data-active={active as never}
      data-slot="pagination-link"
      isDisabled={isDisabled}
      {...rest}
    >
      {local.children}
    </Button>
  );
};

/** The button to the page before. */
export const PaginationPrevious = (props: PaginationPreviousProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled"]);
  const context = useContext(PaginationContext);
  const cls = stateClass(local, () => navClass(context));
  const isDisabled = disabledFor(local);
  return (
    <Button class={cls} data-slot="pagination-previous" isDisabled={isDisabled} {...rest}>
      {local.children}
    </Button>
  );
};

/** The button to the page after. */
export const PaginationNext = (props: PaginationNextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled"]);
  const context = useContext(PaginationContext);
  const cls = stateClass(local, () => navClass(context));
  const isDisabled = disabledFor(local);
  return (
    <Button class={cls} data-slot="pagination-next" isDisabled={isDisabled} {...rest}>
      {local.children}
    </Button>
  );
};

/** The arrow of Previous. Any child of yours takes its place. */
export const PaginationPreviousIcon = <E extends keyof JSX.IntrinsicElements = "span">(
  props: PaginationPreviousIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationPreviousIconSpanProps, ["children", "class"]);
  return (
    <dom.span aria-hidden="true" class={local.class} data-slot="pagination-previous-icon" {...rest}>
      {local.children ?? <Icon icon={ChevronLeft} size={16} />}
    </dom.span>
  );
};

/** The arrow of Next. Any child of yours takes its place. */
export const PaginationNextIcon = <E extends keyof JSX.IntrinsicElements = "span">(
  props: PaginationNextIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationNextIconSpanProps, ["children", "class"]);
  return (
    <dom.span aria-hidden="true" class={local.class} data-slot="pagination-next-icon" {...rest}>
      {local.children ?? <Icon icon={ChevronRight} size={16} />}
    </dom.span>
  );
};
