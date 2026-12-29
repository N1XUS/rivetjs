// Ported from HeroUI v3.2.6 packages/react/src/components/date-range-picker/date-range-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import type { DateValue } from "@rivetjs/cdk/date";
import { DateRangePicker as DateRangePickerPrimitive } from "@rivetjs/cdk/date-picker";
import type {
  DateRangePickerProps as DateRangePickerPrimitiveProps,
  DateRangePickerRenderProps,
} from "@rivetjs/cdk/date-picker";
import { resumedId } from "@rivetjs/cdk/id";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Calendar } from "lucide";

import type { DateRangePickerVariants } from "../../../styles/src/components/date-range-picker/index.ts";
import { dateRangePickerVariants } from "../../../styles/src/components/date-range-picker/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dateProps } from "../../utils/date-value.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { openFromField } from "../../utils/field-motion.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { useReturnFocus } from "../date-picker/return-focus.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { portalTheme } from "../../utils/portal-theme.ts";

/**
 * The props that hold dates. They go on as text, since a date object cannot be sent with a page from the
 * server.
 */
const DATE_KEYS = ["value", "defaultValue", "minValue", "maxValue", "placeholderValue"] as const;

/** What the root shares with the parts inside. Empty for parts that stand outside of a `DateRangePicker`. */
type DateRangePickerContext = {
  /** Set inside of a `DateRangePicker`: parts outside of one take only the classes of the app. */
  inRangePicker?: boolean;
};

/** Connects the root with the button and the panel inside. */
const DateRangePickerContext = createContext<DateRangePickerContext>({});

/** The functions that give the class of each part. */
type DateRangePickerSlots = ReturnType<typeof dateRangePickerVariants>;
/** The classes of all parts, made once for the first picker of the page. */
let SLOTS: DateRangePickerSlots | undefined;
/** Gives a part its classes, or `undefined` when it stands outside of a `DateRangePicker`. */
const slotsOf = (context: DateRangePickerContext): DateRangePickerSlots | undefined =>
  context.inRangePicker ? (SLOTS ??= dateRangePickerVariants()) : undefined;
/** The classes for the root itself, which is never outside. */
const rootSlots = (): DateRangePickerSlots => (SLOTS ??= dateRangePickerVariants());

/** What every `DateRangePicker` shares, the same for all because it has no choices. */
const ROOT_CONTEXT: DateRangePickerContext = { inRangePicker: true };
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the whole picker: which dates are chosen, which can be, and whether the calendar is open. */
interface DateRangePickerRootProps<T extends DateValue = DateValue>
  extends DateRangePickerPrimitiveProps<T>, DateRangePickerVariants {
  /** The id of the field. The button gets it with `-button` at the end. @default one of our own */
  id?: string;
}

/**
 * The whole picker. It keeps both dates for the fields and the calendar, and knows whether the calendar is
 * open.
 */
function DateRangePickerRoot<T extends DateValue = DateValue>(
  props: DateRangePickerRootProps<T>,
): JSX.Element {
  const [local, rest] = splitLive(props as DateRangePickerRootProps, [
    "children",
    "class",
    "id",
    "onOpenChange",
    ...DATE_KEYS,
  ]);
  const id = (local.id as string | undefined) ?? resumedId();
  const returnFocus = useReturnFocus(id + "-button");
  const onOpenChange = local.onOpenChange;
  const base = rootSlots().base();
  /** The class of the picker, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, base);
  const cls = hasLiveProp(local, ["class"])
    ? (values: DateRangePickerRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The picker with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <DateRangePickerPrimitive
      data-slot="date-range-picker"
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      id={id}
      class={cls as never}
      onOpenChange={(isOpen: boolean) => {
        returnFocus(isOpen);
        onOpenChange?.(isOpen);
      }}
    >
      {local.children as Content}
    </DateRangePickerPrimitive>
  );

  return (
    <Provider token={DateRangePickerContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
}

/** Props of the button that opens the calendar. Give it an `aria-label` when it holds only an icon. */
interface DateRangePickerTriggerProps extends ButtonPrimitiveProps {}

/** The button in the field that opens the calendar, as a rule in the `Suffix`. */
const DateRangePickerTrigger = (props: DateRangePickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DateRangePickerContext);
  const trigger = slotsOf(context)?.trigger();
  /** The class of the button, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, trigger);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ButtonPrimitive data-slot="date-range-picker-trigger" {...(rest as object)} class={cls as never}>
      {local.children as Content}
    </ButtonPrimitive>
  );
};

/** Props of the icon in the button, whatever element it is drawn as. */
interface DateRangePickerTriggerIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in place of the calendar. @default a calendar */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the icon that is drawn as a `span`, the default. */
type DateRangePickerTriggerIndicatorSpanProps = DateRangePickerTriggerIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof DateRangePickerTriggerIndicatorProps>;

/** The icon in the button that opens the calendar. Screen readers skip it. */
const DateRangePickerTriggerIndicator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: DateRangePickerTriggerIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DateRangePickerTriggerIndicatorSpanProps, ["children", "class"]);
  const context = useContext(DateRangePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.triggerIndicator, local.class)}
      data-slot="date-range-picker-trigger-indicator"
      {...(rest as object)}
    >
      {local.children || <Icon icon={Calendar} size="1em" />}
    </dom.span>
  );
};

/** Props of the sign between the two dates, whatever element it is drawn as. */
interface DateRangePickerRangeSeparatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** A sign or a word of yours between the two dates. @default " - " */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the sign that is drawn as a `span`, the default. */
type DateRangePickerRangeSeparatorSpanProps = DateRangePickerRangeSeparatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof DateRangePickerRangeSeparatorProps>;

/** The sign between the first and the last date in the field. Screen readers skip it. */
const DateRangePickerRangeSeparator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: DateRangePickerRangeSeparatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DateRangePickerRangeSeparatorSpanProps, ["children", "class"]);
  const context = useContext(DateRangePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.rangeSeparator, local.class)}
      data-slot="date-range-picker-range-separator"
      {...(rest as object)}
    >
      {local.children === undefined ? " - " : local.children}
    </dom.span>
  );
};

/** Props of the panel with the calendar, which opens at the field. */
interface DateRangePickerPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule a `RangeCalendar`. */
  children: Content;
  /**
   * The panel comes out of the field and goes back into it, and the picked date changes the field with
   * motion. `false`: a short fade, as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/** The panel with the calendar. It comes out of the field, below it unless `placement` says otherwise. */
const DateRangePickerPopover = (props: DateRangePickerPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(DateRangePickerContext);
  const popover = slotsOf(context)?.popover();
  /** The class of the panel, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, popover) as string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The panel, made inside the provider: a `Card` or an `Accordion` in it knows it is on a surface. */
  const content = () => (
    <PopoverPrimitive
      shouldPush
      {...(rest as object)}
      class={cls as never}
      data-slot="date-range-picker-popover"
      motion={local.isAnimated === false ? undefined : openFromField}
      placement={local.placement ?? "bottom"}
    >
      {local.children}
    </PopoverPrimitive>
  );

  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

export {
  DateRangePickerContext,
  DateRangePickerRoot,
  DateRangePickerTrigger,
  DateRangePickerTriggerIndicator,
  DateRangePickerRangeSeparator,
  DateRangePickerPopover,
};

export type {
  DateRangePickerRootProps,
  DateRangePickerTriggerProps,
  DateRangePickerTriggerIndicatorProps,
  DateRangePickerRangeSeparatorProps,
  DateRangePickerPopoverProps,
};
