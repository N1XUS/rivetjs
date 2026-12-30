import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { TimeFieldStateContext } from "@rivetjs/cdk/date-field";
import type { DateFieldRenderProps } from "@rivetjs/cdk/date-field";
import { DialogTrigger } from "@rivetjs/cdk/dialog";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { ownerDisabled, ownerOf, ownerReadOnly } from "@rivetjs/cdk/state/date-field";
import type { TimeValue } from "@rivetjs/cdk/state/time-field";
import { TimeWheels } from "@rivetjs/cdk/time-wheels";
import type { TimeWheelsProps } from "@rivetjs/cdk/time-wheels";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Clock } from "lucide";

import type { TimePickerVariants } from "../../../styles/src/components/time-picker/index.ts";
import { timePickerVariants } from "../../../styles/src/components/time-picker/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, liveClass, splitLive } from "../../utils/live.tsx";
import { TimeFieldRoot } from "../time-field/time-field.tsx";
import type { TimeFieldRootProps } from "../time-field/time-field.tsx";
import type { Picker, PickerMarkProps, PickerPanelProps } from "../../utils/picker-parts.tsx";
import { pickerClass, PickerContext, pickerMark, pickerPanel } from "../../utils/picker-parts.tsx";

/** The functions that give the class of each part. */
type TimePickerSlots = ReturnType<typeof timePickerVariants>;
/** The classes of all parts, made once for the first picker of the page. */
let SLOTS: TimePickerSlots | undefined;
/** The classes of all parts, for the root and for wheels, which look the same outside of a picker. */
const allSlots = (): TimePickerSlots => (SLOTS ??= timePickerVariants());
/** What every `TimePicker` shares, the same for all because it has no choices. */
const PICKER: Picker = { slots: allSlots };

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
  // Written out, not through `pickerClass`: the class goes to another component of ours, and only so can the build
  // see that both never clash. Else the page loads 9 KB to merge them.
  const classOf = () => composeTwRenderProps(local.class as never, base);
  const cls = liveClass<DateFieldRenderProps>(hasLiveProp(local, ["class"]), classOf);
  /** The picker with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <TimeFieldRoot data-slot="time-picker" {...(rest as object)} class={cls as never}>
      <DialogTrigger isOpen={local.isOpen} defaultOpen={local.defaultOpen} onOpenChange={local.onOpenChange}>
        {local.children as Content}
      </DialogTrigger>
    </TimeFieldRoot>
  );

  return (
    <Provider token={PickerContext} value={PICKER}>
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
  const picker = useContext(PickerContext);
  const state = useContext(TimeFieldStateContext);
  const owner = state ? ownerOf(state) : undefined;
  /** Whether the field cannot be changed now. */
  const isFieldOff = (): boolean => !!owner && (ownerDisabled(owner) || ownerReadOnly(owner));
  const cls = pickerClass<ButtonRenderProps>(local, picker, "trigger");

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
> extends PickerMarkProps<E> {
  /** An icon of yours in place of the clock. @default a clock */
  children?: Content;
}

/** The icon in the button that opens the wheels. Screen readers skip it. */
const TimePickerTriggerIndicator = pickerMark(
  "triggerIndicator",
  "time-picker-trigger-indicator",
  (own) => own || <Icon icon={Clock} size="1em" />,
);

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
interface TimePickerPopoverProps extends PickerPanelProps {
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
const TimePickerPopover: (props: TimePickerPopoverProps) => JSX.Element = pickerPanel({
  dataSlot: "time-picker-popover",
  motion: attachPanelMotion,
  placement: "bottom end",
  targetRect: fieldRect,
  content: () => <TimePickerWheels />,
});

export {
  PickerContext as TimePickerContext,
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
