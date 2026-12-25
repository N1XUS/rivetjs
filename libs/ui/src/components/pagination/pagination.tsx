// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/pagination.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// Rivet:
// - `"use client"` dropped (resume, no hydration pass); `className` → `class`; React types → Rivet JSX types;
//   `react-aria-components/Button` → `@rivetjs/cdk/button`.
// - `PaginationContext` carries plain data `{ size }` instead of the tv `slots` (functions do not serialize on resume): a
//   resumable token (`rv-ui-pagination`, same `{}` default); each part looks the slots up in a module-level memo per size
//   (`slotsOf`), `undefined` outside a `Pagination` (the part then gets only the caller's `class`, = upstream). The size
//   field is a getter only when the root's `size` is live (`hasLiveProp`).
// - The root's element is created inside the provider (`content()` thunk: Rivet JSX builds nodes eagerly).
// - Props are read lazily (`splitLive`); bodies cast `props` to the default-element shape (a split of the generic
//   intersection is TS2590).
// - `Link` / `Previous` / `Next`: the composed class / `isDisabled` are locals, which reach cdk `Button` as plain values (no
//   getter), so a live `class` goes in as a render-prop function (`renderClass`), a live `isDisabled` as an accessor; a live
//   `isActive` reaches `aria-current` / `data-active` as accessors (the cdk spread resolves them).
// - Default icons: upstream's inline `IconChevronLeft` / `IconChevronRight` svgs → lucide `ChevronLeft` / `ChevronRight`
//   (16px) via `@rivetjs/kit/icon`. `children ?? <Icon/>`: any child replaces the icon (Rivet children are slots).
// - Rivet addition (identity spec §4.2, plan T22): auto form — a root with `total` (and no children) renders Content > Item >
//   Previous, one Link per page of `paginationRange(page, total, siblings, boundaries)` (Ellipsis in the gaps), Next.
//   `page` = number / two-way Signal / accessor (cdk `controllable`), `defaultPage`, `onPageChange`; `previousLabel` /
//   `nextLabel` (default "Previous" / "Next") next to the icons. Children win over `total`.
// - The auto form has a fixed number of places, 7 or 5 by its own width (a container query, so the first picture is right without a script):
//   the markup holds the pages of both rows, `data-only="wide" | "narrow"` says which ones belong to one of them only. The gaps are buttons
//   that jump five pages. Where the words do not fit, Previous / Next are arrows and keep their names.
// - `isAnimated` (default `true`): the mark glides and the numbers slide (`pagination-motion.ts`, loaded on demand; `data-pages-motion`).
//   Only the auto form: with own `Pagination.Link`s nobody says when the page is about to change, and the numbers may be new elements.
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import { computed, createContext, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronLeft, ChevronRight } from "lucide";

import type { PaginationVariants } from "../../../styles/src/components/pagination/index.ts";
import { paginationVariants } from "../../../styles/src/components/pagination/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { DEV } from "#dev";
import { movePages } from "./pagination-motion.ts";

/* -------------------------------------------------------------------------------------------------
 * Pagination Context
 * -----------------------------------------------------------------------------------------------*/
interface PaginationContext {
  size?: PaginationVariants["size"];
  /** `true` inside a `Pagination` (the size may be `undefined` = default). */
  inPagination?: boolean;
}

const PaginationContext = createContext<PaginationContext>({});

type PaginationSlots = ReturnType<typeof paginationVariants>;
type PaginationSize = NonNullable<PaginationVariants["size"]>;

const SLOTS: Partial<Record<PaginationSize | "default", PaginationSlots>> = {};
const slotsFor = (size: PaginationVariants["size"]): PaginationSlots => (SLOTS[size ?? "default"] ??= paginationVariants({ size }));

/** Upstream `use(PaginationContext).slots`: the nearest `Pagination`'s slots, `undefined` outside one. */
const slotsOf = (context: PaginationContext): PaginationSlots | undefined => (context.inPagination ? slotsFor(context.size) : undefined);

/* -------------------------------------------------------------------------------------------------
 * Pagination Root
 * -----------------------------------------------------------------------------------------------*/
interface PaginationRootProps<E extends keyof JSX.IntrinsicElements = "nav"> extends DOMRenderProps<E, undefined> {
  /** The compound parts (`Pagination.Content` …). Without children, `total` renders the auto form. */
  children?: Content;
  class?: string;
  /** Pagination size. */
  size?: PaginationVariants["size"];
  /** Auto form: number of pages (with no children, the root renders Previous, page links with ellipses, Next). */
  total?: number;
  /** Auto form: current page (1-based): a value (controlled, with `onPageChange`), a two-way Signal or an accessor. */
  page?: number | Signal<number> | (() => number);
  /** Auto form: uncontrolled start page. @default 1 */
  defaultPage?: number;
  /** Auto form: called with the new page. */
  onPageChange?: (page: number) => void;
  /** Auto form: pages shown on each side of the current one. @default 1 */
  siblings?: number;
  /** Auto form: pages always shown at the start and the end. @default 1 */
  boundaries?: number;
  /** Auto form: text next to the previous icon. @default "Previous" */
  previousLabel?: Content;
  /** Auto form: text next to the next icon. @default "Next" */
  nextLabel?: Content;
  /** Auto form: name of the button in the gap before the current page, which goes five pages back. @default "Five pages back" */
  jumpBackLabel?: string;
  /** Auto form: name of the button in the gap after the current page, which goes five pages on. @default "Five pages forward" */
  jumpForwardLabel?: string;
  /** Auto form: the mark glides to the new page and the numbers slide; `false`: at once. @default true */
  isAnimated?: boolean;
}

/** A page number, or a gap (`"start-ellipsis"` / `"end-ellipsis"`: unique keys for the keyed list). */
type PaginationRangeItem = number | "start-ellipsis" | "end-ellipsis";

const range = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
};

/** `page` as a whole number in 1…`total` (`NaN` → 1). */
const clampPage = (page: number, total: number): number => Math.min(Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1), Math.max(1, total));

/**
 * Rivet: the pages the auto form shows — `boundaries` pages at each end, `siblings` around `page`, an ellipsis per gap of
 * two or more pages (a gap of one shows the page). The item count is constant for a given `total` (no layout jump).
 */
function paginationRange(page: number, total: number, siblings = 1, boundaries = 1): PaginationRangeItem[] {
  // Guards: whole numbers only, `Infinity` / `NaN` totals render nothing, `page` clamped into 1…total.
  total = Number.isFinite(total) ? Math.floor(total) : 0;
  if (total <= 0) return [];
  siblings = Number.isFinite(siblings) ? Math.max(0, Math.floor(siblings)) : 1;
  boundaries = Number.isFinite(boundaries) ? Math.max(0, Math.floor(boundaries)) : 1;
  page = clampPage(page, total);
  const start = range(1, Math.min(boundaries, total));
  const end = range(Math.max(total - boundaries + 1, boundaries + 1), total);
  const siblingsStart = Math.max(Math.min(page - siblings, total - boundaries - siblings * 2 - 1), boundaries + 2);
  const siblingsEnd = Math.min(Math.max(page + siblings, boundaries + siblings * 2 + 2), end.length > 0 ? end[0]! - 2 : total - 1);
  const out: PaginationRangeItem[] = [...start];
  if (siblingsStart > boundaries + 2) out.push("start-ellipsis");
  else if (boundaries + 1 < total - boundaries) out.push(boundaries + 1);
  out.push(...range(siblingsStart, siblingsEnd));
  if (siblingsEnd < total - boundaries - 1) out.push("end-ellipsis");
  else if (total - boundaries > boundaries) out.push(total - boundaries);
  out.push(...end);
  return out;
}

type PaginationRootNavProps = PaginationRootProps & Omit<JSX.IntrinsicElements["nav"], keyof PaginationRootProps>;

const PaginationRoot = <E extends keyof JSX.IntrinsicElements = "nav">(props: PaginationRootProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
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
  const auto = local.children === undefined && local.total !== undefined;
  const contextValue: PaginationContext = hasLiveProp(local, ["size"])
    ? {
        inPagination: true,
        get size() {
          return local.size;
        },
      }
    : { inPagination: true, size: local.size };

  // The class says how the places go into the room there is, so it is in the markup.
  const classOf = (): string | undefined => {
    if (!auto) return local.class;
    const isLong = (local.total ?? 0) > 999 || paginationRange(1, local.total ?? 0, local.siblings, local.boundaries).length > 7;
    return `pagination--auto${isLong ? " pagination--long" : ""}${local.class ? ` ${local.class}` : ""}`;
  };
  const content = () => (
    <dom.nav
      aria-label="pagination"
      data-pages-motion={auto && local.isAnimated !== false ? "" : undefined}
      data-slot="pagination"
      role="navigation"
      {...rest}
      class={composeSlotClassName(slotsFor(local.size).base, classOf())}
    >
      {auto ? <PaginationAuto {...(local as PaginationAutoProps)} /> : local.children}
    </dom.nav>
  );

  return (
    <Provider token={PaginationContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Auto (Rivet)
 * -----------------------------------------------------------------------------------------------*/
type PaginationAutoProps = Pick<
  PaginationRootProps,
  | "total"
  | "page"
  | "defaultPage"
  | "onPageChange"
  | "siblings"
  | "boundaries"
  | "previousLabel"
  | "nextLabel"
  | "jumpBackLabel"
  | "jumpForwardLabel"
  | "isAnimated"
>;

/** How far the button in a gap goes. */
const JUMP = 5;

interface PaginationPlaces {
  /** The pages of both rows, in order. */
  all: PaginationRangeItem[];
  wide: PaginationRangeItem[];
  narrow: PaginationRangeItem[];
}

/** The row of a wide and of a narrow pagination in one: the narrow one has no siblings and one page at each end. */
function paginationPlaces(page: number, total: number, siblings?: number, boundaries = 1): PaginationPlaces {
  const wide = paginationRange(page, total, siblings, boundaries);
  const narrow = paginationRange(page, total, 0, Math.min(1, boundaries));
  // A gap stands beside the page at its end, also where the other row has numbers instead.
  const edge = (item: PaginationRangeItem): number => {
    if (typeof item === "number") return item;
    const row = wide.includes(item) ? wide : narrow;
    return item === "start-ellipsis" ? ((row[row.indexOf(item) - 1] as number) ?? 0) + 0.5 : ((row[row.indexOf(item) + 1] as number) ?? total + 1) - 0.5;
  };
  const all = [...wide, ...narrow.filter((item) => !wide.includes(item))].sort((a, b) => edge(a) - edge(b));
  return { all, wide, narrow };
}

const PaginationAuto = (props: PaginationAutoProps): JSX.Element => {
  // A live plain `page` (`page={p()}`) reaches the state as a read-only accessor (a const arrow: resumable).
  const pageOf = (): number => props.page as number;
  const state = controllable(hasLiveProp(props, ["page"]) && typeof props.page === "number" ? pageOf : props.page, props.defaultPage ?? 1, props.onPageChange);
  const total = (): number => props.total ?? 1;
  // The shown page: a `page` outside 1…total is clamped (no page without an active link; Previous / Next step from it).
  const current = (): number => clampPage(state.value(), total());
  const places = computed(() => paginationPlaces(current(), total(), props.siblings, props.boundaries));
  const pages = (): PaginationRangeItem[] => places().all;
  /** The row a place belongs to, when it is not in both. */
  const only = (item: PaginationRangeItem): string | undefined => {
    const { wide, narrow } = places();
    return !narrow.includes(item) ? "wide" : wide.includes(item) ? undefined : "narrow";
  };
  // Before the numbers: its effect has to run while the old page is still there.
  const list = typeof document === "undefined" ? undefined : movePages(current, () => props.isAnimated !== false);
  const jump = (event: { target: Element }, by: number): void => {
    const row = event.target.closest("ul");
    setControlledValue(state, clampPage(current() + by, total()));
    // The gap may be gone, and the focus with it: the page it led to takes it. Not at once: the first click of a page is drawn a task later.
    setTimeout(() => {
      if (row?.isConnected && document.activeElement === document.body) row.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
    }, 50);
  };
  return (
    <PaginationContent ref={list as never}>
      <PaginationItem>
        <PaginationPrevious isDisabled={current() <= 1} onPress={() => setControlledValue(state, Math.max(1, current() - 1))}>
          <PaginationPreviousIcon />
          <span>{props.previousLabel ?? "Previous"}</span>
        </PaginationPrevious>
      </PaginationItem>
      <For each={pages} by={(item: PaginationRangeItem) => item}>
        {(item: () => PaginationRangeItem) => (
          <PaginationItem data-only={only(item())}>
            {typeof item() === "number" ? (
              <PaginationLink isActive={item() === current()} onPress={() => setControlledValue(state, item() as number)}>
                {item()}
              </PaginationLink>
            ) : (
              <PaginationLink
                aria-label={item() === "start-ellipsis" ? (props.jumpBackLabel ?? "Five pages back") : (props.jumpForwardLabel ?? "Five pages forward")}
                class="pagination__link--jump"
                data-slot="pagination-jump"
                onPress={(event) => jump(event, item() === "start-ellipsis" ? -JUMP : JUMP)}
              >
                <PaginationEllipsis />
              </PaginationLink>
            )}
          </PaginationItem>
        )}
      </For>
      <PaginationItem>
        <PaginationNext isDisabled={current() >= total()} onPress={() => setControlledValue(state, Math.min(total(), current() + 1))}>
          <span>{props.nextLabel ?? "Next"}</span>
          <PaginationNextIcon />
        </PaginationNext>
      </PaginationItem>
    </PaginationContent>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Summary
 * -----------------------------------------------------------------------------------------------*/
interface PaginationSummaryProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  children: Content;
  class?: string;
}

type PaginationSummaryDivProps = PaginationSummaryProps & Omit<JSX.IntrinsicElements["div"], keyof PaginationSummaryProps>;

const PaginationSummary = <E extends keyof JSX.IntrinsicElements = "div">(props: PaginationSummaryProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationSummaryDivProps, ["children", "class"]);
  const context = useContext(PaginationContext);

  // Auto-detect base direction from the summary's own text so mixed number/word content (e.g. "1 to 5 of 10 invoices") is
  // not bidi-reordered by an RTL ancestor. User-provided `dir` still overrides via the rest props.
  return (
    <dom.div class={composeSlotClassName(slotsOf(context)?.summary, local.class)} data-slot="pagination-summary" dir="auto" {...rest}>
      {local.children}
    </dom.div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Content
 * -----------------------------------------------------------------------------------------------*/
interface PaginationContentProps<E extends keyof JSX.IntrinsicElements = "ul"> extends DOMRenderProps<E, undefined> {
  children: Content;
  class?: string;
}

type PaginationContentUlProps = PaginationContentProps & Omit<JSX.IntrinsicElements["ul"], keyof PaginationContentProps>;

const PaginationContent = <E extends keyof JSX.IntrinsicElements = "ul">(props: PaginationContentProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationContentUlProps, ["children", "class"]);
  const context = useContext(PaginationContext);

  return (
    <dom.ul class={composeSlotClassName(slotsOf(context)?.content, local.class)} data-slot="pagination-content" {...rest}>
      {local.children}
    </dom.ul>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Item
 * -----------------------------------------------------------------------------------------------*/
interface PaginationItemProps<E extends keyof JSX.IntrinsicElements = "li"> extends DOMRenderProps<E, undefined> {
  children: Content;
  class?: string;
}

type PaginationItemLiProps = PaginationItemProps & Omit<JSX.IntrinsicElements["li"], keyof PaginationItemProps>;

const PaginationItem = <E extends keyof JSX.IntrinsicElements = "li">(props: PaginationItemProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationItemLiProps, ["children", "class"]);
  const context = useContext(PaginationContext);

  return (
    <dom.li class={composeSlotClassName(slotsOf(context)?.item, local.class)} data-slot="pagination-item" {...rest}>
      {local.children}
    </dom.li>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Link
 * -----------------------------------------------------------------------------------------------*/
interface PaginationLinkProps extends ButtonPrimitiveProps {
  class?: ButtonPrimitiveProps["class"];
  children: ButtonPrimitiveProps["children"];
  isActive?: boolean;
}

const PaginationLink = (props: PaginationLinkProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isActive", "isDisabled"]);
  const context = useContext(PaginationContext);
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(context)?.link());
  const cls = hasLiveProp(local, ["class"]) ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();
  // A local reaches cdk Button as a plain value: a live `isDisabled` goes in as an accessor (a const arrow: resumable).
  const isDisabledOf = () => !!local.isDisabled;
  const isDisabled = hasLiveProp(local, ["isDisabled"]) ? isDisabledOf : local.isDisabled;
  const live = hasLiveProp(local, ["isActive"]);
  const current = live ? () => (local.isActive ? "page" : undefined) : local.isActive ? "page" : undefined;
  const active = live ? () => (local.isActive ? "true" : undefined) : local.isActive ? "true" : undefined;

  return (
    <ButtonPrimitive
      aria-current={current as never}
      class={cls as never}
      data-active={active as never}
      data-slot="pagination-link"
      isDisabled={isDisabled as never}
      {...rest}
    >
      {local.children}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Previous
 * -----------------------------------------------------------------------------------------------*/
interface PaginationPreviousProps extends ButtonPrimitiveProps {
  class?: ButtonPrimitiveProps["class"];
  children: ButtonPrimitiveProps["children"];
}

const PaginationPrevious = (props: PaginationPreviousProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled"]);
  const context = useContext(PaginationContext);
  const classOf = () => composeTwRenderProps(local.class as never, `${slotsOf(context)?.link() ?? ""} pagination__link--nav`.trim());
  const cls = hasLiveProp(local, ["class"]) ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();
  // A local reaches cdk Button as a plain value: a live `isDisabled` goes in as an accessor (a const arrow: resumable).
  const isDisabledOf = () => !!local.isDisabled;
  const isDisabled = hasLiveProp(local, ["isDisabled"]) ? isDisabledOf : local.isDisabled;

  return (
    <ButtonPrimitive class={cls as never} data-slot="pagination-previous" isDisabled={isDisabled as never} {...rest}>
      {local.children}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Previous Icon
 * -----------------------------------------------------------------------------------------------*/
interface PaginationPreviousIconProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  children?: Content;
  class?: string;
}

type PaginationPreviousIconSpanProps = PaginationPreviousIconProps & Omit<JSX.IntrinsicElements["span"], keyof PaginationPreviousIconProps>;

const PaginationPreviousIcon = <E extends keyof JSX.IntrinsicElements = "span">(
  props: PaginationPreviousIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationPreviousIconSpanProps, ["children", "class"]);

  return (
    <dom.span aria-hidden="true" class={local.class} data-slot="pagination-previous-icon" {...rest}>
      {local.children ?? <Icon icon={ChevronLeft} size={16} />}
    </dom.span>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Next
 * -----------------------------------------------------------------------------------------------*/
interface PaginationNextProps extends ButtonPrimitiveProps {
  class?: ButtonPrimitiveProps["class"];
  children: ButtonPrimitiveProps["children"];
}

const PaginationNext = (props: PaginationNextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled"]);
  const context = useContext(PaginationContext);
  const classOf = () => composeTwRenderProps(local.class as never, `${slotsOf(context)?.link() ?? ""} pagination__link--nav`.trim());
  const cls = hasLiveProp(local, ["class"]) ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();
  // A local reaches cdk Button as a plain value: a live `isDisabled` goes in as an accessor (a const arrow: resumable).
  const isDisabledOf = () => !!local.isDisabled;
  const isDisabled = hasLiveProp(local, ["isDisabled"]) ? isDisabledOf : local.isDisabled;

  return (
    <ButtonPrimitive class={cls as never} data-slot="pagination-next" isDisabled={isDisabled as never} {...rest}>
      {local.children}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Next Icon
 * -----------------------------------------------------------------------------------------------*/
interface PaginationNextIconProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  children?: Content;
  class?: string;
}

type PaginationNextIconSpanProps = PaginationNextIconProps & Omit<JSX.IntrinsicElements["span"], keyof PaginationNextIconProps>;

const PaginationNextIcon = <E extends keyof JSX.IntrinsicElements = "span">(props: PaginationNextIconProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationNextIconSpanProps, ["children", "class"]);

  return (
    <dom.span aria-hidden="true" class={local.class} data-slot="pagination-next-icon" {...rest}>
      {local.children ?? <Icon icon={ChevronRight} size={16} />}
    </dom.span>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Pagination Ellipsis
 * -----------------------------------------------------------------------------------------------*/
interface PaginationEllipsisProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  class?: string;
}

type PaginationEllipsisSpanProps = PaginationEllipsisProps & Omit<JSX.IntrinsicElements["span"], keyof PaginationEllipsisProps>;

const PaginationEllipsis = <E extends keyof JSX.IntrinsicElements = "span">(props: PaginationEllipsisProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
  const [local, rest] = splitLive(props as PaginationEllipsisSpanProps, ["class"]);
  const context = useContext(PaginationContext);

  return (
    <dom.span aria-hidden="true" class={composeSlotClassName(slotsOf(context)?.ellipsis, local.class)} data-slot="pagination-ellipsis" {...rest}>
      {"\u2026"}
    </dom.span>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  paginationPlaces,
  paginationRange,
  PaginationRoot,
  PaginationSummary,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationPreviousIcon,
  PaginationNext,
  PaginationNextIcon,
  PaginationEllipsis,
};

export type {
  PaginationRangeItem,
  PaginationRootProps,
  PaginationRootNavProps,
  PaginationSummaryDivProps,
  PaginationContentUlProps,
  PaginationItemLiProps,
  PaginationPreviousIconSpanProps,
  PaginationNextIconSpanProps,
  PaginationEllipsisSpanProps,
  PaginationSummaryProps,
  PaginationContentProps,
  PaginationItemProps,
  PaginationLinkProps,
  PaginationPreviousProps,
  PaginationPreviousIconProps,
  PaginationNextProps,
  PaginationNextIconProps,
  PaginationEllipsisProps,
};
