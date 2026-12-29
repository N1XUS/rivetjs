import type { Change } from "./change.ts";
import { isResized } from "./measure.ts";
import type { Copy, Shape } from "./measure.ts";
import type { SceneParts } from "./parts.ts";

/** Tells whether an element has another size than when it was measured. While it moves the scene itself has a fixed one. */
const isOutdated = ({ element, w, h, children }: Copy): boolean =>
  Math.abs(element.offsetWidth - w) >= 1 ||
  Math.abs(element.offsetHeight - h) >= 1 ||
  children.some(isOutdated);

/** Notices content that changes its size, at rest and on the way. `isHeld` tells whether a finger pulls. */
export function createSizes({ view }: SceneParts, change: Change, isHeld: () => boolean) {
  const watched = new WeakSet<HTMLElement>();
  let width = view.innerWidth;

  /** Plans a change again when something in it is not as large as it was. */
  const correct = (): void => {
    if (!isHeld() && change.rested().some(({ items }) => items.some(isOutdated))) change.again();
  };
  const observer = new ResizeObserver(() => {
    if (change.moving().length) return correct();
    const last = change.measure();
    if (width !== view.innerWidth) {
      // The window changed, not the content.
      width = view.innerWidth;
      return;
    }
    if (isResized(last, change.rested())) change.resize(last);
  });

  /** Observes an item once: twice would report it again. */
  const watchItem = ({ element, children }: Copy): void => {
    if (!watched.has(element)) observer.observe(element);
    watched.add(element);
    children.forEach(watchItem);
  };

  return {
    /** Observes the box of a scene. */
    watchScene: (scene: HTMLElement): void => observer.observe(scene),
    /** Observes everything in these scenes. */
    watchItems(shapes: Shape[]): void {
      for (const { items } of shapes) items.forEach(watchItem);
    },
    /** Stops observing all of them. */
    destroy: (): void => observer.disconnect(),
  };
}
