import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";

/** What an open layer does with the events of the page. */
interface OpenEventsHost {
  /** Takes a `keydown` before the page gets it. */
  onKey: (event: KeyboardEvent) => void;
  /** Closes the layer: a press outside of it, or another size of the window. */
  close: () => void;
}

/** Whether something is in the menu, and not on the page behind it. */
const isInMenu = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest("[data-hold-menu]") !== null;

/** Under the layer nothing scrolls, and a press on the backdrop does not move the focus. */
const keepStill = (event: Event): void => {
  if (!isInMenu(event.target)) event.preventDefault();
};

/** Makes the function that takes over the page for an open layer. What that one returns gives the page back. */
export function createOpenEvents(
  page: Document,
  { onKey, close }: OpenEventsHost,
): (layer: HTMLElement) => () => void {
  const view = page.defaultView!;
  /** Closes on a press beside the menu. */
  const onDown = (event: PointerEvent): void => {
    if (event.isPrimary && !isInMenu(event.target)) close();
  };
  /** Another size of the window puts everything into another place. */
  const onResize = (): void => close();

  return (layer) => {
    page.addEventListener("keydown", onKey, true);
    page.addEventListener("pointerdown", onDown, true);
    view.addEventListener("resize", onResize);
    layer.addEventListener("wheel", keepStill, { passive: false });
    layer.addEventListener("mousedown", keepStill);
    const showPage = ariaHideOutside([layer]);
    return () => {
      showPage();
      page.removeEventListener("keydown", onKey, true);
      page.removeEventListener("pointerdown", onDown, true);
      view.removeEventListener("resize", onResize);
      layer.removeEventListener("wheel", keepStill);
      layer.removeEventListener("mousedown", keepStill);
    };
  };
}
