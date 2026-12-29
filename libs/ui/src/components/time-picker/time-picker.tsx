import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { TimeFieldStateContext } from "@rivetjs/cdk/date-field";
import type { DateFieldRenderProps } from "@rivetjs/cdk/date-field";
import { DialogTrigger } from "@rivetjs/cdk/dialog";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { ownerDisabled, ownerOf, ownerReadOnly } from "@rivetjs/cdk/state/date-field";
import type { TimeValue } from "@rivetjs/cdk/state/time-field";
import { TimeWheels } from "@rivetjs/cdk/time-wheels";
import type { TimeWheelsProps } from "@rivetjs/cdk/time-wheels";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Clock } from "lucide";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import type { TimePickerVariants } from "../../../styles/src/components/time-picker/index.ts";
import { timePickerVariants } from "../../../styles/src/components/time-picker/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { TimeFieldRoot } from "../time-field/time-field.tsx";
import type { TimeFieldRootProps } from "../time-field/time-field.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `TimePicker`. */
type TimePickerContext = {
  /** Set inside of a `TimePicker`: parts outside of one take only the classes of the app. */
  inPicker?: boolean;
};

/** Connects the root with the button and the panel inside. */
const TimePickerContext = createContext<TimePickerContext>({});

/** The functions that give the class of each part. */
type TimePickerSlots = ReturnType<typeof timePickerVariants>;
/** The classes of all parts, made once for the first picker of the page. */
let SLOTS: TimePickerSlots | undefined;
/** The classes of all parts, for the root and for wheels, which look the same outside of a picker. */
const allSlots = (): TimePickerSlots => (SLOTS ??= timePickerVariants());
/** Gives a part its classes, or `undefined` when it stands outside of a `TimePicker`. */
const slotsOf = (context: TimePickerContext): TimePickerSlots | undefined =>
  context.inPicker ? allSlots() : undefined;

/** What every `TimePicker` shares, the same for all because it has no choices. */
const ROOT_CONTEXT: TimePickerContext = { inPicker: true };
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the whole picker: which time is chosen, which can be, and whether the wheels are open. */
interface TimePickerRootProps<T extends TimeValue = TimeValue>
  extends TimeFieldRootProps<T>, TimePickerVariants {
  /**
   * Whether the wheels are open: a value with `onOpenChange`, a two-way signal, or a function that is only
   * read.
   */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the wheels are open at first, when the picker keeps that itself. @default false */
  defaultOpen?: boolean;
  /** Called when the wheels open or close, by the button, by Escape or by a press outside. */
  onOpenChange?: (isOpen: boolean) => void;
}

/**
 * The whole picker. It keeps the time for the field and the wheels, and knows whether the wheels are open.
 */
function TimePickerRoot<T extends TimeValue = TimeValue>(props: TimePickerRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as TimePickerRootProps, [
    "children",
    "class",
    "isOpen",
    "defaultOpen",
    "onOpenChange",
  ]);
  const base = allSlots().base();
  /** The class of the picker, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, base);
  const cls = hasLiveProp(local, ["class"])
    ? (values: DateFieldRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The picker with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <TimeFieldRoot data-slot="time-picker" {...(rest as object)} class={cls as never}>
      <DialogTrigger isOpen={local.isOpen} defaultOpen={local.defaultOpen} onOpenChange={local.onOpenChange}>
        {local.children as Content}
      </DialogTrigger>
    </TimeFieldRoot>
  );

  return (
    <Provider token={TimePickerContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
}

/** Props of the button that opens the wheels. Give it an `aria-label` when it holds only an icon. */
interface TimePickerTriggerProps extends ButtonPrimitiveProps {}

/**
 * The button in the field that opens the wheels, as a rule in the `Suffix`. It is off while the field is
 * disabled or read-only.
 */
const TimePickerTrigger = (props: TimePickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled"]);
  const context = useContext(TimePickerContext);
  const state = useContext(TimeFieldStateContext);
  const owner = state ? ownerOf(state) : undefined;
  /** Whether the field cannot be changed now. */
  const isFieldOff = (): boolean => !!owner && (ownerDisabled(owner) || ownerReadOnly(owner));
  const trigger = slotsOf(context)?.trigger();
  /** The class of the button, ours and the app's together. */
  const classOf = () => composeTwRenderProps(local.class as never, trigger);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <ButtonPrimitive
      data-slot="time-picker-trigger"
      {...(rest as object)}
      isDisabled={isFieldOff() || (local.isDisabled as boolean | undefined)}
      class={cls as never}
    >
      {local.children as Content}
    </ButtonPrimitive>
  );
};

/** Props of the icon in the button, whatever element it is drawn as. */
interface TimePickerTriggerIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in place of the clock. @default a clock */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the icon that is drawn as a `span`, the default. */
type TimePickerTriggerIndicatorSpanProps = TimePickerTriggerIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof TimePickerTriggerIndicatorProps>;

/** The icon in the button that opens the wheels. Screen readers skip it. */
const TimePickerTriggerIndicator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: TimePickerTriggerIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TimePickerTriggerIndicatorSpanProps, ["children", "class"]);
  const context = useContext(TimePickerContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.triggerIndicator, local.class)}
      data-slot="time-picker-trigger-indicator"
      {...(rest as object)}
    >
      {local.children || <Icon icon={Clock} size="1em" />}
    </dom.span>
  );
};

/** Props of the wheels: the steps of minutes and seconds, and how many rows are seen. */
interface TimePickerWheelsProps extends TimeWheelsProps {}

/**
 * The wheels for hour, minute, second, and AM or PM where the language has it. The first one takes the focus
 * when they appear, unless `autoFocus` is `false`.
 */
const TimePickerWheels = (props: TimePickerWheelsProps): JSX.Element => {
  const slots = allSlots();
  const { class: cls, wheelClass, itemClass, autoFocus, ...rest } = props;
  return (
    <TimeWheels
      {...rest}
      autoFocus={autoFocus ?? true}
      class={composeSlotClassName(slots.wheels, cls)}
      wheelClass={composeSlotClassName(slots.wheel, wheelClass)}
      itemClass={composeSlotClassName(slots.item, itemClass)}
    />
  );
};

/**
 * Where the panel opens: at the whole field the button stands in, as in a date picker, else at the button.
 */
const fieldRect = (button: Element): DOMRect | null => {
  const field = button.closest('[data-slot="date-input-group"]') ?? button;
  return field.getClientRects().length ? field.getBoundingClientRect() : null;
};

/** Props of the panel with the wheels, which opens at the field. */
interface TimePickerPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel. Give a function: it is made only when the panel opens. @default the wheels */
  children?: Content;
  /**
   * The panel comes out of the field and goes back into it. `false`: a short fade, as styles alone can do it.
   * Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/** The panel with the wheels. It comes out of the field, below its end unless `placement` says otherwise. */
const TimePickerPopover = (props: TimePickerPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(TimePickerContext);
  const popover = slotsOf(context)?.popover();
  /** The class of the panel, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, popover) as string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  const children = local.children ?? (() => <TimePickerWheels />);
  /** The panel, made inside the provider: a `Card` or an `Accordion` in it knows it is on a surface. */
  const content = () => (
    <PopoverPrimitive
      shouldPush
      getTargetRect={fieldRect}
      {...(rest as object)}
      class={cls as never}
      data-slot="time-picker-popover"
      motion={local.isAnimated === false ? undefined : attachPanelMotion}
      placement={local.placement ?? "bottom end"}
    >
      {children}
    </PopoverPrimitive>
  );

  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

export {
  TimePickerContext,
  TimePickerRoot,
  TimePickerTrigger,
  TimePickerTriggerIndicator,
  TimePickerPopover,
  TimePickerWheels,
};

export type {
  TimePickerRootProps,
  TimePickerTriggerProps,
  TimePickerTriggerIndicatorProps,
  TimePickerPopoverProps,
  TimePickerWheelsProps,
};
