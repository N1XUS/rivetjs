import { sheetMotion, type SheetMotionController, type SheetMotionOptions } from "@rivetjs/cdk/sheet-motion";
import { closeOverlay, type OverlayTriggerState } from "@rivetjs/cdk/state/overlays";

import { around } from "./open-state.ts";
import { firstSnapIndex, resetSheetSnap, setSheetSnapIndex, type SheetState } from "./sheet-state.ts";

/** Lets the effects of a dialog share the drag, which there is only in the browser. */
export interface DragHolder {
  /** Moves the sheet. Missing before the dialog is there and after it is gone. */
  controller?: SheetMotionController;
}

const FOCUSABLE = [
  "button:not([disabled])",
  "[href]",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/** Marks what moves along with the sheet, so that its CSS transitions wait until the finger is gone. */
const markDragging = (elements: (HTMLElement | null)[], isDragging: boolean): void => {
  for (const element of elements) {
    if (isDragging) element?.setAttribute("data-sheet-dragging", "true");
    else element?.removeAttribute("data-sheet-dragging");
  }
};

/** Writes how much of the sheet is in view, 0 to 1, for the CSS of an element that moves along. */
const writeShown = (element: HTMLElement | null, name: string, shown: number): void =>
  element?.style.setProperty(name, String(+shown.toFixed(4)));

/** What the drag takes from the options of the sheet as it is. */
const dragOptions = (state: SheetState): Omit<SheetMotionOptions, "close"> => ({
  placement: state.placement,
  dismissible: state.isDismissable,
  snapPoints: state.snapPoints,
  activeSnapIndex: firstSnapIndex(state),
  /** Remembers the snap point that a release landed on. */
  onSnap: (index) => setSheetSnapIndex(state, index),
  closeThreshold: state.closeThreshold,
  sequential: state.snapToSequentialPoint,
  handle: state.isHandleOnly ? '[data-slot="sheet-handle"]' : undefined,
  fadeFromIndex: state.fadeFromIndex,
  // A sheet that floats away from the edge has no gap to fill when it is pulled too far.
  bleed: !state.isDetached,
  /** Tells the app that the finger is gone and whether the sheet stays. */
  onRelease: (event, isOpen) => state.onRelease?.(event, isOpen),
});

/** Lets fingers move a sheet that is on the page. Gives back what ends that, which also resets the snap point. */
export function attachDrag(
  dialog: HTMLElement,
  state: SheetState,
  overlay: OverlayTriggerState | null | undefined,
  holder: DragHolder,
): () => void {
  const backdrop = dialog.closest<HTMLElement>('[data-slot="sheet-backdrop"]');
  const { wrapper, parent } = around(dialog, state);
  const alongside = [wrapper, parent, backdrop];
  const controller = sheetMotion(dialog, {
    ...dragOptions(state),
    backdrop,
    close: () => overlay && closeOverlay(overlay),
    onDrag: (event, percentage) => {
      markDragging(alongside, true);
      state.onDrag?.(event, percentage);
    },
    onProgress: (shown) => {
      writeShown(wrapper, "--sheet-open-progress", shown);
      writeShown(parent, "--sheet-nested-progress", shown);
    },
    onSettle: () => markDragging(alongside, false),
  });
  holder.controller = controller;
  if (state.shouldAutoFocus) focusFirst(dialog);
  return () => {
    controller.destroy();
    if (holder.controller === controller) holder.controller = undefined;
    markDragging(alongside, false);
    wrapper?.style.removeProperty("--sheet-open-progress");
    parent?.style.removeProperty("--sheet-nested-progress");
    resetSheetSnap(state);
  };
}

/** Focuses the first control in the sheet, one frame later, after the dialog took the focus itself. */
const focusFirst = (dialog: HTMLElement): void => {
  dialog.ownerDocument.defaultView?.requestAnimationFrame(() =>
    dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus(),
  );
};

/** Moves the sheet to a snap point that the app or a press on the handle chose. One it stands at already changes nothing. */
export function followSnap(holder: DragHolder, index: number): void {
  const { controller } = holder;
  if (controller && index >= 0 && index !== controller.index()) controller.snapTo(index);
}
