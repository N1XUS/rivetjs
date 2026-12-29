import type { SheetState } from "./sheet-state.ts";

/** What reacts to a sheet outside of it. */
interface Around {
  /** The page that is scaled back, if the sheet asks for that. */
  wrapper: HTMLElement | null;
  /** The dialog of the sheet around this one, for a nested sheet. */
  parent: HTMLElement | null;
}

/** Finds the page behind the sheet and the sheet around it. */
export function around(dialog: HTMLElement, state: SheetState): Around {
  const page = dialog.ownerDocument;
  return {
    wrapper: state.shouldScaleBackground ? page.querySelector<HTMLElement>("[data-sheet-wrapper]") : null,
    parent: state.parentId ? sheetWithId(page, state.parentId) : null,
  };
}

/** Finds a sheet by its id. The id is compared, and not put into a selector: it may hold any sign. */
const sheetWithId = (page: Document, id: string): HTMLElement | null =>
  [...page.querySelectorAll<HTMLElement>("[data-sheet-id]")].find((sheet) => sheet.dataset.sheetId === id) ??
  null;

/** Sets a mark for the CSS, or takes it away. */
const mark = (element: HTMLElement | null, name: string, isOn: boolean): void => {
  if (isOn) element?.setAttribute(name, "true");
  else element?.removeAttribute(name);
};

/** Shows around the sheet whether it is open: the page is scaled back, the sheet around it steps back. */
export function showOpenState(dialog: HTMLElement, state: SheetState, isOpen: boolean): () => void {
  const { wrapper, parent } = around(dialog, state);
  mark(wrapper, "data-sheet-scaled", isOpen);
  mark(parent, "data-sheet-nested-open", isOpen);
  const stopWaiting = state.onAnimationEnd && afterAnimations(dialog, () => state.onAnimationEnd?.(isOpen));
  return () => {
    stopWaiting?.();
    if (!isOpen) return;
    mark(wrapper, "data-sheet-scaled", false);
    mark(parent, "data-sheet-nested-open", false);
  };
}

/** Calls back when the way in or out is over. Gives back what cancels the call. */
function afterAnimations(dialog: HTMLElement, callback: () => void): () => void {
  let isCancelled = false;
  const layers =
    dialog.closest<HTMLElement>('[data-slot="sheet-backdrop"], [data-slot="sheet-content"]') ?? dialog;
  // The transitions start one frame after the attributes that ask for them.
  dialog.ownerDocument.defaultView?.requestAnimationFrame(() => {
    const animations = "getAnimations" in layers ? layers.getAnimations({ subtree: true }) : [];
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!isCancelled) callback();
    });
  });
  return () => {
    isCancelled = true;
  };
}

/**
 * Lets a sheet leave that is closed while a drag still settles (Escape right after a release). The drag holds the transitions back
 * until then, and without them backdrop and sheet would be gone at once.
 */
export function letBackdropLeave(backdrop: HTMLElement): void {
  backdrop.style.removeProperty("transition");
  backdrop.querySelector<HTMLElement>('[data-slot="sheet-dialog"]')?.style.removeProperty("transition");
}
