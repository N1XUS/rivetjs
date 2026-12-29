// Ported from HeroUI v3.2.6 packages/react/src/components/accordion/accordion.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { DisclosureGroupProps, DisclosurePanelProps, DisclosureProps } from "@rivetjs/cdk/disclosure";
import type { HeadingProps as DisclosureHeadingProps } from "@rivetjs/cdk/heading";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { AccordionVariants } from "../../../styles/src/components/accordion/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";

/** What an app passes to `Accordion`, the group of all items. */
export interface AccordionRootProps extends DisclosureGroupProps, AccordionVariants {
  /** Leaves out the line between two items. @default false */
  hideSeparator?: boolean;
}

/** Props of one item. Its `id` is the key it is opened by. */
export interface AccordionItemProps extends DisclosureProps {}

/** Props of the heading around a trigger. Its `level` has to fit the page. */
export interface AccordionHeadingProps extends DisclosureHeadingProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the button that opens and closes an item. */
export interface AccordionTriggerProps extends ButtonProps {}

/** Props of the part that opens and closes. */
export interface AccordionPanelProps extends DisclosurePanelProps {}

/** Props of the sign that shows whether an item is open. */
export interface AccordionIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "svg",
> extends DOMRenderProps<E, undefined> {
  /** Your sign in place of ours, in a `span` that turns with the state. @default a chevron */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the indicator with everything an `svg` takes, which is what it is without `children`. */
export type AccordionIndicatorSvgProps = AccordionIndicatorProps &
  Omit<JSX.IntrinsicElements["svg"], keyof AccordionIndicatorProps>;

/** Props of the space around the words of a panel. */
export interface AccordionBodyProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What an open item shows, text or anything else. */
  children?: Content;
  /** Added to the classes of the inner element, and wins over them. */
  class?: string;
}

/** Props of the body with everything a `div` takes, which is what it is by default. */
export type AccordionBodyDivProps = AccordionBodyProps &
  Omit<JSX.IntrinsicElements["div"], keyof AccordionBodyProps>;
