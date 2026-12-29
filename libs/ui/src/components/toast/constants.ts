// Ported from HeroUI v3.2.6 packages/react/src/components/toast/constants.ts (Apache-2.0, © 2025 NextUI Inc.).

/** Space between two toasts, in pixels. */
export const DEFAULT_GAP = 12;

/** How many toasts are to be seen at once. Older ones fade out and keep counting down. */
export const DEFAULT_MAX_VISIBLE_TOAST = 3;

/** How many toasts the queue keeps: all of them, as each toast hides itself when it is too many. */
export const DEFAULT_RAC_MAX_VISIBLE_TOAST = Number.MAX_SAFE_INTEGER;

/** How much smaller each toast behind the front one is. */
export const DEFAULT_SCALE_FACTOR = 0.05;

/** Width of a toast, in pixels. */
export const DEFAULT_TOAST_WIDTH = 460;

/** After how many milliseconds a toast closes by itself. */
export const DEFAULT_TOAST_TIMEOUT = 4000;

/**
 * How many milliseconds a closing toast stays when no `Toast` on the page reports the end of its exit. A toast on the page goes
 * when its exit animations end: their timing is in `toast.css` alone.
 */
export const DEFAULT_EXIT_DURATION = 300;

/** The keys that focus the toasts: names of modifiers in a `KeyboardEvent`, and `event.code` for the others. */
export const DEFAULT_HOTKEY: string[] = ["altKey", "KeyT"];
