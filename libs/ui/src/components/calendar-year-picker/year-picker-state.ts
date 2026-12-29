import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import type { Signal } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";
import type { YearPickerContextValue } from "./year-picker-context.ts";

/** The props of a calendar that open and close its list of years. */
export interface YearPickerProps {
  /** Whether the year picker is open (a value, or a Signal: two-way). */
  isYearPickerOpen?: boolean | Signal<boolean>;
  /** Called when the year picker opens or closes. */
  onYearPickerOpenChange?: (isYearPickerOpen: boolean) => void;
  /** Whether the year picker is open at first, when the calendar holds that itself. @default false */
  defaultYearPickerOpen?: boolean;
}

/** What the calendar adds for its year picker: where the days are and how the picture moves. */
type CalendarSide = Omit<YearPickerContextValue, "isYearPickerOpen" | "isOpen" | "setIsYearPickerOpen">;

/** Creates what a calendar shares with its year picker, held by the app when it passes `isYearPickerOpen`. */
export function createYearPicker(props: YearPickerProps, calendar: CalendarSide): YearPickerContextValue {
  const open = controllable<boolean>(
    accessorIfLive(props, "isYearPickerOpen") as boolean | Signal<boolean> | undefined,
    props.defaultYearPickerOpen ?? false,
    props.onYearPickerOpenChange,
  );
  const yearPicker: YearPickerContextValue = {
    ...calendar,
    get isYearPickerOpen() {
      return open.value();
    },
    isOpen: () => open.value(),
    setIsYearPickerOpen: (isOpen) => setControlledValue(open, isOpen),
  };
  return yearPicker;
}
