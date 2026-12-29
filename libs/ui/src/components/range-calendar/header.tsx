// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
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
import { RangeCalendarContext, slotsOf } from "./context.ts";

/** Props of the row over the days. */
export interface RangeCalendarHeaderProps<
  E extends keyof JSX.IntrinsicElements = "header",
> extends DOMRenderProps<E, undefined> {
  /** The title and the buttons, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the header as the element takes them. */
type HeaderElementProps = RangeCalendarHeaderProps &
  Omit<JSX.IntrinsicElements["header"], "children" | "class">;

/** The row over the days, with the title and the buttons that turn the page. */
export const RangeCalendarHeader = <E extends keyof JSX.IntrinsicElements = "header">(
  props: RangeCalendarHeaderProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as HeaderElementProps, ["children", "class"]);
  const context = useContext(RangeCalendarContext);
  return (
    <dom.header
      class={composeSlotClassName(slotsOf(context)?.header, local.class)}
      data-slot="range-calendar-header"
      {...(rest as object)}
    >
      {local.children}
    </dom.header>
  );
};

/** Props of the title over the days. */
export interface RangeCalendarHeadingProps extends CalendarHeadingPrimitiveProps {}

/** The month and the year that are shown. */
export const RangeCalendarHeading = (props: RangeCalendarHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "format"]);
  const context = useContext(RangeCalendarContext);
  return (
    <CalendarHeadingPrimitive
      data-slot="range-calendar-heading"
      {...(rest as object)}
      format={local.format ?? "months"}
      class={composeSlotClassName(slotsOf(context)?.heading, local.class as string)}
    />
  );
};

/** Props of the buttons that turn the page. */
export interface RangeCalendarNavButtonProps extends ButtonPrimitiveProps {
  /** Which way the button goes: to the page before or to the page after. */
  slot?: "previous" | "next";
}

/** Goes to the page before or after. An arrow stands in it unless you give your own icon. */
export const RangeCalendarNavButton = (props: RangeCalendarNavButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "slot"]);
  const slots = slotsOf(useContext(RangeCalendarContext));
  const { slot } = local;
  const arrow = slot === "previous" ? ChevronLeft : ChevronRight;
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots?.navButton());
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();
  return (
    <ButtonPrimitive
      data-slot="range-calendar-nav-button"
      slot={slot}
      {...(rest as object)}
      class={cls as never}
    >
      {local.children === undefined ? (
        <Icon
          icon={arrow}
          size={16}
          class={slots?.navButtonIcon()}
          data-slot="range-calendar-nav-button-icon"
        />
      ) : (
        local.children
      )}
    </ButtonPrimitive>
  );
};
