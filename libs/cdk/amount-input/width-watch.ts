/** Watches one element at a time and says when its width has changed, for example because a phone was turned. */
export function createWidthWatch(first: HTMLElement | null, onChange: () => void) {
  let watched: HTMLElement | null = null;
  let width = first?.clientWidth;

  /** Compares the width with the last one, because a new height changes nothing here. */
  const onResize = (): void => {
    if (!watched || watched.clientWidth === width) return;
    width = watched.clientWidth;
    onChange();
  };
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : undefined;

  return {
    /** Watches this element from now on, and no longer the one before. */
    observe(element: HTMLElement | null): void {
      if (element === watched) return;
      observer?.disconnect();
      watched = element;
      if (element) observer?.observe(element);
    },

    /** Stops watching the width of the element. */
    destroy: () => observer?.disconnect(),
  };
}
