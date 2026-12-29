// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/pagination.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { Signal } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { PaginationVariants } from "../../../styles/src/components/pagination/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";

/** The names of all HTML and SVG elements, one of which a part can be drawn as. */
type Tag = keyof JSX.IntrinsicElements;

/** The props of a part together with the attributes of the element it is drawn as. */
type WithAttributes<Props, Element extends Tag> = Props & Omit<JSX.IntrinsicElements[Element], keyof Props>;

/** Props of a pagination made of parts, or made of `total` alone. */
export interface PaginationRootProps<E extends Tag = "nav"> extends DOMRenderProps<E, undefined> {
  /** The parts, in your order (`Pagination.Content` and others). Without them, `total` draws the whole row. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** How big the circles and the words are. @default "md" */
  size?: PaginationVariants["size"];
  /** Number of pages. Without children it draws Previous, the numbers with their gaps, and Next. */
  total?: number;
  /** The current page, from 1, together with `total`: a value that you change in `onPageChange`, a two-way Signal or an accessor. */
  page?: number | Signal<number> | (() => number);
  /** The page to start with when you do not hold it yourself. @default 1 */
  defaultPage?: number;
  /** Called with the page somebody asks for, by a number, a gap, Previous or Next. */
  onPageChange?: (page: number) => void;
  /** How many pages show on each side of the current one. @default 1 */
  siblings?: number;
  /** How many pages always show at the start and at the end. @default 1 */
  boundaries?: number;
  /** The words next to the arrow of the previous page. @default "Previous" */
  previousLabel?: Content;
  /** The words next to the arrow of the next page. @default "Next" */
  nextLabel?: Content;
  /** Name of the button in the gap before the current page, which goes five pages back. @default "Five pages back" */
  jumpBackLabel?: string;
  /** Name of the button in the gap after the current page, which goes five pages on. @default "Five pages forward" */
  jumpForwardLabel?: string;
  /** Lets the mark glide to the new page and the numbers slide, together with `total`. `false`: at once. @default true */
  isAnimated?: boolean;
}

/** Props of the root as a `nav`, which it is unless you say otherwise. */
export type PaginationRootNavProps = WithAttributes<PaginationRootProps, "nav">;

/** The props that say what a row made of `total` shows. */
export type PaginationAutoProps = Pick<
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

/** Props of the text beside the numbers. */
export interface PaginationSummaryProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** What it says, such as "1 to 5 of 10 invoices". */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the summary as a `div`, which it is unless you say otherwise. */
export type PaginationSummaryDivProps = WithAttributes<PaginationSummaryProps, "div">;

/** Props of the list that holds the buttons. */
export interface PaginationContentProps<E extends Tag = "ul"> extends DOMRenderProps<E, undefined> {
  /** The places, each in a `Pagination.Item`. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the list as a `ul`, which it is unless you say otherwise. */
export type PaginationContentUlProps = WithAttributes<PaginationContentProps, "ul">;

/** Props of one place in the list. */
export interface PaginationItemProps<E extends Tag = "li"> extends DOMRenderProps<E, undefined> {
  /** The link, button or gap that stands in this place. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a place as an `li`, which it is unless you say otherwise. */
export type PaginationItemLiProps = WithAttributes<PaginationItemProps, "li">;

/** Props of the button of one page. */
export interface PaginationLinkProps extends ButtonProps {
  /** Added to our classes, and wins over them. A function gets the state of the button. */
  class?: ButtonProps["class"];
  /** The number of the page, or anything of yours. */
  children: ButtonProps["children"];
  /** Marks this page as the current one, also for screen readers. */
  isActive?: boolean;
}

/** Props of the button to the page before. */
export interface PaginationPreviousProps extends ButtonProps {
  /** Added to our classes, and wins over them. A function gets the state of the button. */
  class?: ButtonProps["class"];
  /** The arrow and the words, in your order. */
  children: ButtonProps["children"];
}

/** Props of the button to the page after. */
export interface PaginationNextProps extends ButtonProps {
  /** Added to our classes, and wins over them. A function gets the state of the button. */
  class?: ButtonProps["class"];
  /** The words and the arrow, in your order. */
  children: ButtonProps["children"];
}

/** Props of the arrow in the Previous button. */
export interface PaginationPreviousIconProps<E extends Tag = "span"> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in its place. @default an arrow to the left */
  children?: Content;
  /** Class of the element around the icon. */
  class?: string;
}

/** Props of the arrow as a `span`, which it is unless you say otherwise. */
export type PaginationPreviousIconSpanProps = WithAttributes<PaginationPreviousIconProps, "span">;

/** Props of the arrow in the Next button. */
export interface PaginationNextIconProps<E extends Tag = "span"> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in its place. @default an arrow to the right */
  children?: Content;
  /** Class of the element around the icon. */
  class?: string;
}

/** Props of the arrow as a `span`, which it is unless you say otherwise. */
export type PaginationNextIconSpanProps = WithAttributes<PaginationNextIconProps, "span">;

/** Props of the dots for pages that are left out. */
export interface PaginationEllipsisProps<E extends Tag = "span"> extends DOMRenderProps<E, undefined> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the dots as a `span`, which they are unless you say otherwise. */
export type PaginationEllipsisSpanProps = WithAttributes<PaginationEllipsisProps, "span">;
