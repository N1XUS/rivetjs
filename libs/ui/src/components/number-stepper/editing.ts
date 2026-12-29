/** Shows the input while its text is edited, else the display. */
const markEditing = (wrapper: Element | null | undefined, isEditing: boolean): void => {
  if (isEditing) wrapper?.setAttribute("data-editing", "true");
  else wrapper?.removeAttribute("data-editing");
};

/** The element around input and display that an event happened in. */
const wrapperOf = (event: Event): Element | null =>
  (event.target as Element).closest("[data-slot=number-stepper-value]");

/** Whether the text is being edited at the time of this event. */
export const isEditing = (event: Event): boolean => !!wrapperOf(event)?.hasAttribute("data-editing");

/** The text is edited from now on, for example as an input method starts. */
export const startEditing = (event: Event): void => markEditing(wrapperOf(event), true);

/** The edit is over, for example as the focus leaves. */
export const endEditing = (event: Event): void => markEditing(wrapperOf(event), false);

/** Keys that change the value, or take it as Enter does: after them the display shows again. */
const STEP_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Enter"]);
/** Keys that move the caret, so somebody is at work in the text. */
const CARET_KEYS = new Set(["ArrowLeft", "ArrowRight"]);

/** A key that changes the value ends the edit, one that moves the caret or selects all starts it. */
export const editByKey = (event: KeyboardEvent): void => {
  const isSelectAll = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a";
  if (STEP_KEYS.has(event.key)) endEditing(event);
  else if (CARET_KEYS.has(event.key) || isSelectAll) startEditing(event);
};

/** Typing, pasting and deleting start an edit. Enter does not, though Chrome reports a line break for it. */
export const editByInput = (event: InputEvent): void => {
  if (event.inputType !== "insertLineBreak" && event.inputType !== "insertParagraph") startEditing(event);
};

/** A press on the text places the caret in it. */
export const editByPointer = (event: PointerEvent): void => {
  if ((event.target as Element).localName === "input") startEditing(event);
};

/** A press of plus or minus is a step, so the display shows again. */
export const endEditingByButton = (button: Element): void => {
  const root = button.closest("[data-slot=number-stepper]");
  markEditing(root?.querySelector("[data-slot=number-stepper-value]"), false);
};
