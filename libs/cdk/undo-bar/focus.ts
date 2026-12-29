import { holderOf, moveFocus } from "../gestures/index.tsx";
import { itemOf, othersOf, partOf } from "./parts.ts";

/** What can have the focus in a row or in a bar. */
const CONTROLS = "a[href], button:not(:disabled), input:not(:disabled), [tabindex='0']";

/** What has the focus in this row, `null` when it is somewhere else. */
export const holderIn = (root: HTMLElement): HTMLElement | null => {
  const holder = holderOf(root.ownerDocument);
  return holder && root.contains(holder) ? holder : null;
};

/** The way back is where the focus goes when the row folds. */
export const focusBar = (root: HTMLElement, pill: HTMLElement): void =>
  moveFocus(partOf<HTMLElement>(root, "button") ?? pill.querySelector<HTMLElement>(CONTROLS));

/** Gives the focus back to the row: to its trigger, else to what had it `before`, else to its first control. */
export const focusRow = (content: HTMLElement, before: HTMLElement | null): void =>
  moveFocus(
    content.querySelector<HTMLElement>("[data-undo-trigger]") ??
      (before?.isConnected ? before : null) ??
      content.querySelector<HTMLElement>(CONTROLS),
  );

/** The next row takes over the keyboard from a row that goes. */
export const passFocus = (root: HTMLElement): void => {
  if (!root.contains(root.ownerDocument.activeElement)) return;
  const item = itemOf(root);
  /** Whether a row is seen, and stands below this one. */
  const isBelow = (element: HTMLElement): boolean =>
    (item.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 &&
    element.offsetHeight > 0;
  const all = othersOf(root);
  const next = all.find(isBelow) ?? all.at(-1);
  const target = next?.querySelector<HTMLElement>(`[data-undo-trigger], ${CONTROLS}`);
  if (target) moveFocus(target);
};
