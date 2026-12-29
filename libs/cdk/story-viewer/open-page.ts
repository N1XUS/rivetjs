import { controlIn, directionOf, usesArrows } from "../gestures/index.tsx";
import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";

/** What the page can cause while the viewer is open. */
interface PageActions {
  /** Closes the viewer, for the Escape key. */
  close(): void;
  /** Goes to the next picture or the one before, for the arrow keys. */
  step(by: 1 | -1): void;
  /** Stops the clock or lets it run again, for the space key. */
  togglePaused(): void;
  /** Called when the page is shown again or hidden. */
  onVisibility(): void;
}

/** Hides everything around the viewer, holds the page still and takes its keys. Returns what undoes it. */
export function holdPage(layer: HTMLElement, frame: HTMLElement, actions: PageActions): () => void {
  const document = layer.ownerDocument;

  /** Finds what a key does; nothing for the keys of a field, a slider or a button. */
  const actionOf = ({ key, target }: KeyboardEvent): (() => void) | undefined => {
    if (key === "Escape") return actions.close;
    if (usesArrows(target)) return undefined;
    if (key === " ") return controlIn(target, frame) ? undefined : actions.togglePaused;
    if (key !== "ArrowRight" && key !== "ArrowLeft") return undefined;
    const forwards = directionOf(frame) > 0 ? "ArrowRight" : "ArrowLeft";
    return () => actions.step(key === forwards ? 1 : -1);
  };

  /** Runs the action of a key and keeps the key from everybody else. */
  const onKey = (event: KeyboardEvent): void => {
    const run = actionOf(event);
    if (!run) return;
    run();
    event.preventDefault();
    event.stopPropagation();
  };
  /** Keeps a wheel from scrolling the page behind. */
  const onWheel = (event: Event): void => event.preventDefault();

  document.addEventListener("keydown", onKey, true);
  document.addEventListener("visibilitychange", actions.onVisibility);
  layer.addEventListener("wheel", onWheel, { passive: false });
  const showOutside = ariaHideOutside([layer], { shouldUseInert: true });

  return () => {
    showOutside();
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("visibilitychange", actions.onVisibility);
    layer.removeEventListener("wheel", onWheel);
  };
}
