// Ported from HeroUI v3.2.6 packages/react/src/components/date-range-picker/date-range-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import type { DateValue } from "@rivetjs/cdk/date";
import { DateRangePicker as DateRangePickerPrimitive } from "@rivetjs/cdk/date-picker";
import type {
  DateRangePickerProps as DateRangePickerPrimitiveProps,
  DateRangePickerRenderProps,
} from "@rivetjs/cdk/date-picker";
import { Icon } from "@rivetjs/kit/icon";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Calendar } from "lucide";

import type { DateRangePickerVariants } from "../../../styles/src/components/date-range-picker/index.ts";
import { dateRangePickerVariants } from "../../../styles/src/components/date-range-picker/index.ts";
import { dateProps } from "../../utils/date-value.ts";
import { openFromField } from "../../utils/field-motion.ts";
import { splitLive } from "../../utils/live.tsx";
import type { Picker, PickerMarkProps, PickerPanelProps } from "../../utils/picker-parts.tsx";
import {
  pickerClass,
  PickerContext,
  pickerMark,
  pickerPanel,
  pickerTrigger,
} from "../../utils/picker-parts.tsx";
import { datePickerState } from "../date-picker/date-picker-state.tsx";

/**
 * The props that hold dates. They go on as text, since a date object cannot be sent with a page from the
 * server.
 */
const DATE_KEYS = ["value", "defaultValue", "minValue", "maxValue", "placeholderValue"] as const;

/** The functions that give the class of each part. */
type DateRangePickerSlots = ReturnType<typeof dateRangePickerVariants>;
/** The classes of all parts, made once for the first picker of the page. */
let SLOTS: DateRangePickerSlots | undefined;
/** What every `DateRangePicker` shares, the same for all because it has no choices. */
const PICKER: Picker = { slots: () => (SLOTS ??= dateRangePickerVariants()) };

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
  const state = datePickerState(local);
  const cls = pickerClass<DateRangePickerRenderProps>(local, PICKER, "base");
  /** The picker with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <DateRangePickerPrimitive
      data-slot="date-range-picker"
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      id={state.id}
      class={cls as never}
      onOpenChange={state.onOpenChange}
    >
      {local.children as Content}
    </DateRangePickerPrimitive>
  );

  return (
    <Provider token={PickerContext} value={PICKER}>
      {content()}
    </Provider>
  );
}

/** Props of the button that opens the calendar. Give it an `aria-label` when it holds only an icon. */
interface DateRangePickerTriggerProps extends ButtonPrimitiveProps {}

/** The button in the field that opens the calendar, as a rule in the `Suffix`. */
const DateRangePickerTrigger: (props: DateRangePickerTriggerProps) => JSX.Element =
  pickerTrigger("date-range-picker-trigger");

/** Props of the icon in the button, whatever element it is drawn as. */
interface DateRangePickerTriggerIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends PickerMarkProps<E> {
  /** An icon of yours in place of the calendar. @default a calendar */
  children?: Content;
}

/** The icon in the button that opens the calendar. Screen readers skip it. */
const DateRangePickerTriggerIndicator = pickerMark(
  "triggerIndicator",
  "date-range-picker-trigger-indicator",
  (own) => own || <Icon icon={Calendar} size="1em" />,
);

/** Props of the sign between the two dates, whatever element it is drawn as. */
interface DateRangePickerRangeSeparatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends PickerMarkProps<E> {
  /** A sign or a word of yours between the two dates. @default " - " */
  children?: Content;
}

/** The sign between the first and the last date in the field. Screen readers skip it. */
const DateRangePickerRangeSeparator = pickerMark(
  "rangeSeparator",
  "date-range-picker-range-separator",
  (own) => (own === undefined ? " - " : own),
);

/** Props of the panel with the calendar, which opens at the field. */
interface DateRangePickerPopoverProps extends PickerPanelProps {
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
const DateRangePickerPopover: (props: DateRangePickerPopoverProps) => JSX.Element = pickerPanel({
  dataSlot: "date-range-picker-popover",
  motion: openFromField,
  placement: "bottom",
});

export {
  PickerContext as DateRangePickerContext,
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
