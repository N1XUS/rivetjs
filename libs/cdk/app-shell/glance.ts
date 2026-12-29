import { partOf } from "./parts.ts";
import type { Stage } from "./stage.ts";

/** How long the menu stays after the pointer has left it, in ms: a hand that cuts a corner must not lose it. */
const LEAVE = 160;
/** The spring of the card with the menu: a little quicker than a menu that stays. */
const GLANCE_SPRING = { stiffness: 330, damping: 35 } as const;

/** What a glance needs to know of the shell. */
export interface GlanceOptions {
  /** Whether the menu is shut away completely, so that there is something to glance at. */
  isAway: () => boolean;
  /** Whether something in the menu has to keep it, for example an open list. */
  isBusy: () => boolean;
}

/** A look at a hidden menu without opening it. */
export interface Glance {
  /** Shuts the menu again, for example because it is opened for good. */
  end: (isQuiet?: boolean) => void;
  /** Stops listening and shuts the menu. */
  destroy: () => void;
}

/**
 * Shows a hidden menu while a mouse is at the edge it hides behind. The shell carries `data-glance` meanwhile; the stylesheet lays the
 * menu over the page then.
 */
export function attachGlance(root: HTMLElement, stage: Stage, { isAway, isBusy }: GlanceOptions): Glance {
  const zone = partOf(root, "rim");
  const menu = partOf(root, "menu");
  let timer = 0;

  /** Shows the menu or shuts it, with a way. */
  function set(isShown: boolean, isQuiet = false): void {
    clearTimeout(timer);
    if (isShown === root.hasAttribute("data-glance")) return;
    root.toggleAttribute("data-glance", isShown);
    if (!isQuiet) stage.play(GLANCE_SPRING);
  }

  /** Opens for a mouse or a pen; a finger pulls the menu out instead. */
  function onEnter(event: PointerEvent): void {
    if (event.pointerType !== "touch" && isAway()) set(true);
  }

  /** Keeps the menu while the pointer is in it. */
  const onStay = (): void => clearTimeout(timer);

  /** Shuts the menu a moment after the pointer has left. */
  function onLeave(): void {
    clearTimeout(timer);
    timer = window.setTimeout(() => (isBusy() ? onLeave() : set(false)), LEAVE);
  }

  zone?.addEventListener("pointerenter", onEnter);
  zone?.addEventListener("pointerleave", onLeave);
  menu?.addEventListener("pointerenter", onStay);
  menu?.addEventListener("pointerleave", onLeave);
  return {
    /** Shuts the menu, with a way or without. */
    end: (isQuiet) => set(false, isQuiet),
    /** Leaves the shell without a glance. */
    destroy() {
      set(false, true);
      zone?.removeEventListener("pointerenter", onEnter);
      zone?.removeEventListener("pointerleave", onLeave);
      menu?.removeEventListener("pointerenter", onStay);
      menu?.removeEventListener("pointerleave", onLeave);
    },
  };
}
