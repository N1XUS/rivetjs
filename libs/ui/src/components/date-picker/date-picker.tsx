// Ported from HeroUI v3.2.6 packages/react/src/components/date-picker/date-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import type { DateValue } from "@rivetjs/cdk/date";
import { DatePicker as DatePickerPrimitive } from "@rivetjs/cdk/date-picker";
import type {
  DatePickerProps as DatePickerPrimitiveProps,
  DatePickerRenderProps,
} from "@rivetjs/cdk/date-picker";
import { resumedId } from "@rivetjs/cdk/id";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Calendar } from "lucide";

import type { DatePickerVariants } from "../../../styles/src/components/date-picker/index.ts";
import { datePickerVariants } from "../../../styles/src/components/date-picker/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dateProps } from "../../utils/date-value.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { openFromField } from "../../utils/field-motion.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { useReturnFocus } from "./return-focus.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

/**
 * The props that hold dates. They go on as text, since a date object cannot be sent with a page from the
 * server.
 */
const DATE_KEYS = ["value", "defaultValue", "minValue", "maxValue", "placeholderValue"] as const;

/** What the root shares with the parts inside. Empty for parts that stand outside of a `DatePicker`. */
type DatePickerContext = {
  /** Set inside of a `DatePicker`: parts outside of one take only the classes of the app. */
  inPicker?: boolean;
};

/** Connects the root with the button and the panel inside. */
const DatePickerContext = createContext<DatePickerContext>({});

/** The functions that give the class of each part. */
type DatePickerSlots = ReturnType<typeof datePickerVariants>;
/** The classes of all parts, made once for the first picker of the page. */
let SLOTS: DatePickerSlots | undefined;
/** Gives a part its classes, or `undefined` when it stands outside of a `DatePicker`. */
const slotsOf = (context: DatePickerContext): DatePickerSlots | undefined =>
  context.inPicker ? (SLOTS ??= datePickerVariants()) : undefined;
/** The classes for the root itself, which is never outside. */
const rootSlots = (): DatePickerSlots => (SLOTS ??= datePickerVariants());

/** What every `DatePicker` shares, the same for all because it has no choices. */
const ROOT_CONTEXT: DatePickerContext = { inPicker: true };
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the whole picker: which date is chosen, which can be, and whether the calendar is open. */
interface DatePickerRootProps<T extends DateValue = DateValue>
  extends DatePickerPrimitiveProps<T>, DatePickerVariants {
  /** The id of the field. The button gets it with `-button` at the end. @default one of our own */
  id?: string;
}

/**
 * The whole picker. It keeps the date for the field and the calendar, and knows whether the calendar is open.
 */
function DatePickerRoot<T extends DateValue = DateValue>(props: DatePickerRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as DatePickerRootProps, [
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
    ? (values: DatePickerRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The picker with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <DatePickerPrimitive
      data-slot="date-picker"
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
    </DatePickerPrimitive>
  );

  return (
    <Provider token={DatePickerContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
}

/** Props of the button that opens the calendar. Give it an `aria-label` when it holds only an icon. */
interface DatePickerTriggerProps extends ButtonPrimitiveProps {}

/** The button in the field that opens the calendar, as a rule in the `Suffix`. */
const DatePickerTrigger = (props: DatePickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DatePickerContext);
  const trigger = slotsOf(context)?.trigger();
  /** The class of the button, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, trigger);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ButtonPrimitive data-slot="date-picker-trigger" {...(rest as object)} class={cls as never}>
      {local.children as Content}
    </ButtonPrimitive>
  );
};

/** Props of the icon in the button, whatever element it is drawn as. */
interface DatePickerTriggerIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in place of the calendar. @default a calendar */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the icon that is drawn as a `span`, the default. */
type DatePickerTriggerIndicatorSpanProps = DatePickerTriggerIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof DatePickerTriggerIndicatorProps>;

/** The icon in the button that opens the calendar. Screen readers skip it. */
const DatePickerTriggerIndicator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: DatePickerTriggerIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DatePickerTriggerIndicatorSpanProps, ["children", "class"]);
  const context = useContext(DatePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.triggerIndicator, local.class)}
      data-slot="date-picker-trigger-indicator"
      {...(rest as object)}
    >
      {local.children || <Icon icon={Calendar} size="1em" />}
    </dom.span>
  );
};

/** Props of the panel with the calendar, which opens at the field. */
interface DatePickerPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule a `Calendar`. */
  children: Content;
  /**
   * The panel comes out of the field and goes back into it, and the picked date changes the field with
   * motion. `false`: a short fade, as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/** The panel with the calendar. It comes out of the field, below it unless `placement` says otherwise. */
const DatePickerPopover = (props: DatePickerPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(DatePickerContext);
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
      data-slot="date-picker-popover"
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
  DatePickerContext,
  DatePickerRoot,
  DatePickerTrigger,
  DatePickerTriggerIndicator,
  DatePickerPopover,
};

export type {
  DatePickerRootProps,
  DatePickerTriggerProps,
  DatePickerTriggerIndicatorProps,
  DatePickerPopoverProps,
};
