const FIELDS = "textarea, input, [contenteditable=true]";

/** Finds the first text field after `box`, as near to it in the page as there is one. */
export function fieldAfter(box: HTMLElement): HTMLElement | undefined {
  /** Tells whether a field stands after the box, and not in it. */
  const isAfter = (field: HTMLElement): boolean =>
    !box.contains(field) && !!(box.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING);
  for (let around = box.parentElement; around; around = around.parentElement) {
    const field = [...around.querySelectorAll<HTMLElement>(FIELDS)].find(isAfter);
    if (field) return field;
  }
  return undefined;
}
