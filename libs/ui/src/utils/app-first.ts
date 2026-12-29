// Rivet-only. A handler of the app on a part that has one of ours: the app's runs first, and `preventDefault()` in it keeps ours from running.
export function appFirst(handler: unknown, event: Event): boolean {
  if (typeof handler === "function") handler(event);
  return !event.defaultPrevented;
}
