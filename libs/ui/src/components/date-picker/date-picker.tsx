// Ported from HeroUI v3.2.6 packages/react/src/components/date-picker/date-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import type { DateValue } from "@rivetjs/cdk/date";
import { DatePicker as DatePickerPrimitive } from "@rivetjs/cdk/date-picker";
import type {
  DatePickerProps as DatePickerPrimitiveProps,
  DatePickerRenderProps,
} from "@rivetjs/cdk/date-picker";
import { Icon } from "@rivetjs/kit/icon";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Calendar } from "lucide";

import type { DatePickerVariants } from "../../../styles/src/components/date-picker/index.ts";
import { datePickerVariants } from "../../../styles/src/components/date-picker/index.ts";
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
import { datePickerState } from "./date-picker-state.tsx";

/**
 * The props that hold dates. They go on as text, since a date object cannot be sent with a page from the
 * server.
 */
const DATE_KEYS = ["value", "defaultValue", "minValue", "maxValue", "placeholderValue"] as const;

/** The functions that give the class of each part. */
type DatePickerSlots = ReturnType<typeof datePickerVariants>;
/** The classes of all parts, made once for the first picker of the page. */
let SLOTS: DatePickerSlots | undefined;
/** What every `DatePicker` shares, the same for all because it has no choices. */
const PICKER: Picker = { slots: () => (SLOTS ??= datePickerVariants()) };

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
  const state = datePickerState(local);
  const cls = pickerClass<DatePickerRenderProps>(local, PICKER, "base");
  /** The picker with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <DatePickerPrimitive
      data-slot="date-picker"
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      id={state.id}
      class={cls as never}
      onOpenChange={state.onOpenChange}
    >
      {local.children as Content}
    </DatePickerPrimitive>
  );

  return (
    <Provider token={PickerContext} value={PICKER}>
      {content()}
    </Provider>
  );
}

/** Props of the button that opens the calendar. Give it an `aria-label` when it holds only an icon. */
interface DatePickerTriggerProps extends ButtonPrimitiveProps {}

/** The button in the field that opens the calendar, as a rule in the `Suffix`. */
const DatePickerTrigger: (props: DatePickerTriggerProps) => JSX.Element =
  pickerTrigger("date-picker-trigger");

/** Props of the icon in the button, whatever element it is drawn as. */
interface DatePickerTriggerIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends PickerMarkProps<E> {
  /** An icon of yours in place of the calendar. @default a calendar */
  children?: Content;
}

/** The icon in the button that opens the calendar. Screen readers skip it. */
const DatePickerTriggerIndicator = pickerMark(
  "triggerIndicator",
  "date-picker-trigger-indicator",
  (own) => own || <Icon icon={Calendar} size="1em" />,
);

/** Props of the panel with the calendar, which opens at the field. */
interface DatePickerPopoverProps extends PickerPanelProps {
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
const DatePickerPopover: (props: DatePickerPopoverProps) => JSX.Element = pickerPanel({
  dataSlot: "date-picker-popover",
  motion: openFromField,
  placement: "bottom",
});

export {
  PickerContext as DatePickerContext,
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
