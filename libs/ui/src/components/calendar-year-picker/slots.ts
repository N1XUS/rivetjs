import { calendarYearPickerVariants } from "../../../styles/src/components/calendar-year-picker/index.ts";

/** The functions that give the class of each part. */
type YearPickerSlots = ReturnType<typeof calendarYearPickerVariants>;

let slots: YearPickerSlots | undefined;

/** The classes of all parts, made when the first year picker needs them. */
export const yearPickerSlots = (): YearPickerSlots => (slots ??= calendarYearPickerVariants());
