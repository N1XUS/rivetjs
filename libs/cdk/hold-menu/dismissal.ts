import { reducesMotion } from "../gestures/index.tsx";
import { FLUID } from "./motion.ts";

/** A trigger that is still there after this many milliseconds was kept by the app. */
const GONE_WITHIN = 400;

/** All triggers of the page. A lifted copy is none: the one after the last must not be its own copy. */
export const triggersOf = (page: Document): HTMLElement[] =>
  [...page.querySelectorAll<HTMLElement>("[data-hold-trigger]")].filter(
    (each) => !each.closest("[data-hold-lift]"),
  );

/** `true` once `element` has left the document, `false` when it is still there after a while. */
export const hasLeft = (element: HTMLElement): Promise<boolean> =>
  new Promise((resolve) => {
    const start = performance.now();
    /** Asks again with every frame until one of the two is true. */
    const check = (): void => {
      if (!element.isConnected) resolve(true);
      else if (performance.now() - start > GONE_WITHIN) resolve(false);
      else requestAnimationFrame(check);
    };
    check();
  });

/** Notes where the neighbours are. The returned function slides them from there to where they are then. */
export function rememberPlaces(triggers: HTMLElement[]): () => void {
  const places = triggers.map(itemOf).map((item) => [item, item.getBoundingClientRect()] as const);
  return () => {
    if (reducesMotion()) return;
    for (const [item, before] of places) slideFrom(item, before);
  };
}

/** The list item around a trigger, or the trigger. */
const itemOf = (trigger: HTMLElement): HTMLElement =>
  trigger.closest<HTMLElement>("li, [role=listitem]") ?? trigger;

/** Lets an item slide from where it was to where it is now. */
const slideFrom = (item: HTMLElement, before: DOMRect): void => {
  const now = item.getBoundingClientRect();
  const x = before.left - now.left;
  const y = before.top - now.top;
  if (!item.isConnected || (!x && !y)) return;
  item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], {
    duration: 300,
    easing: FLUID,
  });
};

/** Focuses the trigger, or in one that takes no focus its menu button, else its first link or button. */
export const focusIn = (trigger: HTMLElement | undefined, focus: (element: HTMLElement) => void): void => {
  if (!trigger) return;
  focus(trigger);
  if (trigger.ownerDocument.activeElement === trigger) return;
  const inside =
    trigger.querySelector<HTMLElement>("[data-hold-button]") ??
    trigger.querySelector<HTMLElement>("a[href], button, [tabindex]");
  if (inside) focus(inside);
};
