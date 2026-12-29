/** Reads how far down the page, or the part of it that scrolls, stands. */
const placeOf = (target: EventTarget | null): number =>
  (target instanceof Element ? target : document.scrollingElement)?.scrollTop ?? 0;

/**
 * Has the module that moves the bar fetched at the first scroll, or at once on a page that comes back further down. The module hears of
 * the scroll only when that led down. Returns the way to stop.
 */
export function watchFirstScroll(wake: (cause?: Event) => Promise<void>): () => void {
  const listening = new AbortController();
  const start = placeOf(document);
  /** Fetches the module at the first scroll. */
  const onScroll = (event: Event): void => {
    listening.abort();
    void wake(placeOf(event.target) > start ? event : undefined);
  };
  if (start) void wake();
  else
    document.addEventListener("scroll", onScroll, { capture: true, passive: true, signal: listening.signal });
  return () => listening.abort();
}
