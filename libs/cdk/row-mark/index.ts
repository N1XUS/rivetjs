// `@rivetjs/cdk/row-mark`: one mark under the pointer for any list of rows (menu, options, tree), instead of a background on each row.
//
// - The mark is the `::before` of the list: nothing is added to its rows. Its look and its stacking (behind the rows) are the styles'
//   business; this module writes the place, the size and the corners of the row to `--rv-row-mark-top`, `-left`, `-width`, `-height` and
//   `-radius`, shows and hides it with `data-row-mark="on"`, and sets `data-row-mark=""` on a list that has one.
// - It has the height of its row all the way. It starts at most one row away, and its first picture is already on the move: slower or
//   farther, it trails behind the pointer.
// - A pointer moves it. Keys do not: whoever types sees the focus ring of the row, which is there at once.
// - What is between the rows (separators, gaps, headers) keeps it. It goes when the pointer leaves the list, and over a disabled row.
import { clamp, reducesMotion } from "../gestures/utils.ts";

const ROWS = '[role^="menuitem"], [role="option"]';
const NAMES = ["--rv-row-mark-top", "--rv-row-mark-left", "--rv-row-mark-width", "--rv-row-mark-height", "--rv-row-mark-radius"] as const;
/** On top of what moves the mark together with its list (`list-motion`). */
const GLIDE = { duration: 120, easing: "cubic-bezier(.12,.75,.25,1)", pseudoElement: "::before", composite: "add" } as const;
const FRAME = 16;
/** Keys that move the focus in a list, also when the list is moved from a field outside of it. */
const MOVES = /^(Arrow|Page|Home$|End$|Escape$)/;

export interface RowMarkOptions {
  /** Selector of the rows. Default: menu items and options. */
  rows?: string;
}
export interface RowMarkController {
  /** After a change the module cannot see (rows that only got another place): the mark stays under a row that did not move, else it goes. */
  check(): void;
  destroy(): void;
}
/** `attachRowMark`: the `rowMark` of a cdk `Menu`. */
export type RowMark = (list: HTMLElement) => { destroy(): void };

interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
}

const px = (value: number): string => `${value.toFixed(2)}px`;

export function attachRowMark(list: HTMLElement, { rows = ROWS }: RowMarkOptions = {}): RowMarkController {
  let row: HTMLElement | undefined;
  let place: Place | undefined;
  let glide: Animation | undefined;
  /** Where the pointer is, and where it was when the mark went without it: that pointer tells nothing until it moves. */
  let pointer = "";
  let still = "";

  /**
   * Where a row lies in the list, in pixels of its styles. A row on its way (the list was sorted) is measured where it goes to. The
   * rectangle knows parts of a pixel, but also every transform: it counts where both agree.
   */
  const placeOf = (element: HTMLElement): Place => {
    let left = 0;
    let top = 0;
    let box: HTMLElement | null = element;
    while (box && box !== list) {
      const outer = box.offsetParent as HTMLElement | null;
      const isBetween = outer && outer !== list;
      left += box.offsetLeft + (isBetween ? outer.clientLeft - outer.scrollLeft : 0);
      top += box.offsetTop + (isBetween ? outer.clientTop - outer.scrollTop : 0);
      box = outer;
    }
    const { offsetWidth: width, offsetHeight: height } = element;
    const [at, edge] = [element.getBoundingClientRect(), list.getBoundingClientRect()];
    // Not 1 under a CSS `zoom`.
    const scale = Math.abs(edge.width - list.offsetWidth) > 1 && edge.width ? edge.width / list.offsetWidth : 1;
    const seen = {
      left: (at.left - edge.left) / scale - list.clientLeft + list.scrollLeft,
      top: (at.top - edge.top) / scale - list.clientTop + list.scrollTop,
      width: at.width / scale,
      height: at.height / scale,
    };
    const isAtRest = !box || [seen.left - left, seen.top - top, seen.width - width, seen.height - height].every((off) => Math.abs(off) <= 1);
    return isAtRest ? seen : { left, top, width, height };
  };
  const put = (element: HTMLElement, at: Place): void => {
    place = at;
    const values = [px(at.top), px(at.left), px(at.width), px(at.height), getComputedStyle(element).borderRadius];
    NAMES.forEach((name, i) => list.style.setProperty(name, values[i]!));
  };
  const hide = (): void => {
    if (!row) return;
    row = undefined;
    list.dataset.rowMark = "";
  };
  const hideUntilMoved = (): void => {
    still = pointer;
    hide();
  };
  const show = (next: HTMLElement): void => {
    if (next === row) return;
    const isNew = !row;
    // From where it is now, halfway or not.
    const before = isNew ? 0 : place!.top + (glide?.playState === "running" ? new DOMMatrixReadOnly(getComputedStyle(list, "::before").transform).f : 0);
    glide?.cancel();
    glide = undefined;
    put(next, placeOf(next));
    row = next;
    list.dataset.rowMark = "on";
    const { top, height } = place!;
    const way = clamp(before - top, -height, height);
    if (isNew || !way || reducesMotion()) return;
    glide = list.animate([{ transform: `translateY(${px(way)})` }, { transform: "none" }], GLIDE);
    glide.currentTime = FRAME;
  };
  const check = (): void => {
    if (!row) return;
    const isThere = row.isConnected && list.contains(row) && !row.closest("[inert]") && row.offsetHeight > 0;
    const at = isThere ? placeOf(row) : undefined;
    if (at && Math.abs(at.top - place!.top) <= 1 && Math.abs(at.left - place!.left) <= 1) return put(row, at);
    hideUntilMoved();
    // Below the rows that are left it would be room to scroll into.
    for (const name of [NAMES[0], NAMES[3]]) list.style.setProperty(name, "0px");
  };

  const onPointer = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    pointer = `${event.clientX} ${event.clientY}`;
    if (pointer === still) return;
    still = "";
    const next = (event.target as Element).closest<HTMLElement>(rows);
    if (!next || !list.contains(next)) return;
    if (next.closest("[aria-disabled=true], [data-disabled], [inert]")) hide();
    else show(next);
  };
  // On its way to the submenu of a row the pointer leaves the list: the row stays marked. A row of a tree has `aria-expanded` too.
  const leave = (): void => {
    if (!(row?.hasAttribute("aria-haspopup") && row.getAttribute("aria-expanded") === "true")) hide();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (list.contains(event.target as Node) || MOVES.test(event.key)) hideUntilMoved();
  };

  // Rows that came or left, another font, another zoom.
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(check) : undefined;
  sizes?.observe(list);
  const changes = new MutationObserver(check);
  changes.observe(list, { childList: true, subtree: true });
  const page = list.ownerDocument;
  const on = { passive: true };
  list.dataset.rowMark = "";
  // A list that is scrolled under the pointer sends no `pointermove`.
  list.addEventListener("pointerover", onPointer, on);
  list.addEventListener("pointermove", onPointer, on);
  list.addEventListener("pointerleave", leave, on);
  // Before anybody stops the event.
  page.addEventListener("keydown", onKey, { capture: true, passive: true });

  return {
    check,
    destroy() {
      glide?.cancel();
      sizes?.disconnect();
      changes.disconnect();
      list.removeEventListener("pointerover", onPointer);
      list.removeEventListener("pointermove", onPointer);
      list.removeEventListener("pointerleave", leave);
      page.removeEventListener("keydown", onKey, true);
      delete list.dataset.rowMark;
      for (const name of NAMES) list.style.removeProperty(name);
    },
  };
}
