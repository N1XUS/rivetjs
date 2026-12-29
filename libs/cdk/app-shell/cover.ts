import { moveFocus } from "../gestures/focus.ts";
import { preventScroll } from "../overlay/prevent-scroll.ts";
import type { PanelName } from "./fingers.ts";
import { partOf, partSelector, partsOf } from "./parts.ts";

/** Takes care of the page while a panel lies over it. */
export interface Cover {
  /** Notes which panel is over the page now. `isAlone` shuts everything below it off, a card on a tablet leaves the page in use. */
  update: (open: PanelName | undefined, isAlone: boolean) => void;
  /** Gives the page back to keys and scrolling. */
  destroy: () => void;
}

/**
 * Tells the stylesheet how far below the top of the window the shell begins, under a banner for example, so that a panel over the page
 * is as tall as the window.
 */
export function noteDistance(root: HTMLElement): void {
  const isInWindow = root.getAttribute("data-scroll") !== "contained";
  const top = isInWindow ? Math.max(0, root.getBoundingClientRect().top) : 0;
  root.style.setProperty("--shell-away", `${top}px`);
}

/** Finds what cannot be reached while a panel lies over the page. */
function coveredBy(root: HTMLElement, open: PanelName): HTMLElement[] {
  const other: PanelName = open === "menu" ? "aside" : "menu";
  const under = partsOf(root, "fade", `under-${open}`);
  return [partOf(root, "page"), partOf(root, other), ...under].filter(
    (element): element is HTMLElement => !!element,
  );
}

/**
 * Keeps keys and scrolling inside a panel that lies over the page, and brings the focus back to its button afterwards. A press on the
 * shade or Escape shuts it.
 */
export function attachCover(root: HTMLElement, shut: (panel: PanelName) => void): Cover {
  let covering: PanelName | undefined;
  let isLocked = false;
  let below: HTMLElement[] = [];
  let unlock: (() => void) | undefined;

  /** Gives everything below the panel back. */
  function uncover(): void {
    for (const element of below) element.inert = false;
    below = [];
    unlock?.();
    unlock = undefined;
  }

  /** Puts the page out of reach of keys. */
  function cover(open: PanelName): void {
    below = coveredBy(root, open).filter((element) => !element.inert);
    for (const element of below) element.inert = true;
    unlock = preventScroll();
  }

  /** Follows the panels of the shell. */
  function update(open: PanelName | undefined, isAlone: boolean): void {
    const locks = !!open && isAlone;
    if (open === covering && locks === isLocked) return;
    const last = covering;
    covering = open;
    isLocked = locks;
    const panel = last && partOf(root, last);
    const hadFocus = !!panel?.contains(root.ownerDocument.activeElement);
    uncover();
    if (open && locks) cover(open);
    if (!open && hadFocus) moveFocus(partOf(root, "trigger", last));
  }

  /** Shuts the panel by a press on the shade. */
  function onClick(event: MouseEvent): void {
    if (covering && (event.target as Element).matches(partSelector("fade", "dim"))) shut(covering);
  }

  /** Shuts the panel by Escape, unless something in it took the key. */
  function onKey(event: KeyboardEvent): void {
    if (!covering || event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    shut(covering);
  }

  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKey);
  return {
    update,
    /** Leaves the page as it was. */
    destroy() {
      uncover();
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
    },
  };
}
