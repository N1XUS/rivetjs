import { calendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";

/** The functions that give the class of each part. */
type ViewSlots = ReturnType<typeof calendarViewVariants>;

let slots: ViewSlots | undefined;

/** The classes of all parts, made when the first of them is drawn. */
export const viewSlots = (): ViewSlots => (slots ??= calendarViewVariants());
