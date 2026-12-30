import { resumedId } from "@rivetjs/cdk/id";

import { useReturnFocus } from "./return-focus.tsx";

/** The props of a date picker that its root works with itself. */
interface DatePickerLocal {
  /** The id of the field, given by the app. */
  id?: string;
  /** What the app wants to know of the panel. */
  onOpenChange?: (isOpen: boolean) => void;
}

/** What `DatePicker` and `DateRangePicker` hand to the primitive below: the id, and what happens when the panel opens or closes. */
export function datePickerState(local: DatePickerLocal): Required<DatePickerLocal> {
  const id = local.id ?? resumedId();
  const returnFocus = useReturnFocus(id + "-button");
  const onOpenChange = local.onOpenChange;
  return {
    id,
    /** Gives the focus back to the button after a key, then tells the app. */
    onOpenChange: (isOpen) => {
      returnFocus(isOpen);
      onOpenChange?.(isOpen);
    },
  };
}
