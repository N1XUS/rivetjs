// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { CalendarHeading as CalendarHeadingPrimitive } from "@rivetjs/cdk/calendar";
import type { CalendarHeadingProps as CalendarHeadingPrimitiveProps } from "@rivetjs/cdk/calendar";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronLeft, ChevronRight } from "lucide";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CalendarContext, slotsOf } from "./context.ts";

/** Props of the row over the days. */
export interface CalendarHeaderProps<E extends keyof JSX.IntrinsicElements = "header"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The title and the buttons, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the header as the element takes them. */
type HeaderElementProps = CalendarHeaderProps & Omit<JSX.IntrinsicElements["header"], "children" | "class">;

/** The row over the days, with the title and the buttons that turn the page. */
export const CalendarHeader = <E extends keyof JSX.IntrinsicElements = "header">(
  props: CalendarHeaderProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as HeaderElementProps, ["children", "class"]);
  const context = useContext(CalendarContext);
  return (
    <dom.header
      class={composeSlotClassName(slotsOf(context)?.header, local.class)}
      data-slot="calendar-header"
      {...(rest as object)}
    >
      {local.children}
    </dom.header>
  );
};

/** Props of the title over the days. */
export interface CalendarHeadingProps extends CalendarHeadingPrimitiveProps {}

/** The month and the year that are shown. */
export const CalendarHeading = (props: CalendarHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "format"]);
  const context = useContext(CalendarContext);
  return (
    <CalendarHeadingPrimitive
      data-slot="calendar-heading"
      {...(rest as object)}
      format={local.format ?? "months"}
      class={composeSlotClassName(slotsOf(context)?.heading, local.class as string)}
    />
  );
};

/** Props of the buttons that turn the page. */
export interface CalendarNavButtonProps extends ButtonPrimitiveProps {
  /** Which way the button goes: to the page before or to the page after. */
  slot?: "previous" | "next";
}

/** Goes to the page before or after. An arrow stands in it unless you give your own icon. */
export const CalendarNavButton = (props: CalendarNavButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "slot"]);
  const slots = slotsOf(useContext(CalendarContext));
  const { slot } = local;
  const arrow = slot === "previous" ? ChevronLeft : ChevronRight;
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots?.navButton());
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();
  return (
    <ButtonPrimitive data-slot="calendar-nav-button" slot={slot} {...(rest as object)} class={cls as never}>
      {local.children === undefined ? (
        <Icon icon={arrow} size={16} class={slots?.navButtonIcon()} data-slot="calendar-nav-button-icon" />
      ) : (
        local.children
      )}
    </ButtonPrimitive>
  );
};
