// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { QueuedToast, ToastState } from "@rivetjs/cdk/state/toast";
import { computed } from "@rivetjs/reactivity";

import { DEFAULT_GAP, DEFAULT_MAX_VISIBLE_TOAST } from "./constants.ts";
import type { ToastContextValue } from "./context.ts";

/** Where a toast lies in the stack, and what follows from that. */
export interface StackPlace {
  /** Its place from the front, starting at 0. */
  index: () => number;
  /** Whether it is the newest toast, in front of the others. */
  isFrontmost: () => boolean;
  /** Whether the stack is open, with all toasts side by side. */
  isExpanded: () => boolean;
  /** Whether it plays its exit animation. */
  isExiting: () => boolean;
  /** Whether it is behind too many others to be seen. */
  isHidden: () => boolean;
  /** The CSS variables that `toast.css` places it by. */
  style: () => CSSVariables;
}

/** CSS variables and properties by their names. */
export type CSSVariables = Record<string, string | number | undefined>;

/** What a toast knows about itself, next to what the region tells it. */
interface StackPlaceOptions<T extends object> {
  /** The toast that looks for its place. */
  toast: QueuedToast<T>;
  /** The queue that the toast is in. */
  state: ToastState<T>;
  /** What the region shares with its toasts. */
  context: ToastContextValue;
  /** How much smaller each toast behind the front one is. */
  scaleFactor: number;
  /** Its own height in pixels, `undefined` until it is measured. */
  height: () => number | undefined;
}

/** Follows the place of one toast in the stack. */
export function createStackPlace<T extends object>(options: StackPlaceOptions<T>): StackPlace {
  const { toast, state, context, scaleFactor, height } = options;
  const key = toast?.key;
  const gap = context.gap ?? DEFAULT_GAP;
  const maxVisibleToasts = context.maxVisibleToasts ?? DEFAULT_MAX_VISIBLE_TOAST;

  /** The toasts that take up room. The others close up at once around a closing one, which itself keeps its place. */
  const placed = computed(() => {
    const all = state.visibleToasts();
    const exiting = context.exitingKeys?.();
    if (!exiting?.size) return all;
    return all.filter((other) => !exiting.has(other.key) || other.key === key);
  });
  /** Looks the toast up among those that take up room. */
  const index = (): number => placed().indexOf(toast);
  /** Asks the region, which knows the closing toasts. */
  const isExiting = (): boolean => key != null && (context.exitingKeys?.().has(key) ?? false);

  const style = computed<CSSVariables>(() => {
    const at = index();
    const toasts = placed();
    const heights = context.heightsByKey?.() ?? {};
    const own = height();
    const front = heights[toasts[0]?.key ?? ""] ?? own ?? 0;
    let above = 0;
    for (let n = 0; n < at; n++) above += heights[toasts[n]!.key] ?? front;
    const all = state.visibleToasts();
    return {
      "--offset-collapsed": `${at * gap}px`,
      "--offset-expanded": `${above + at * gap}px`,
      "--scale-collapsed": `${1 - at * scaleFactor}`,
      "z-index": isExiting() ? 0 : all.length - all.indexOf(toast),
      "--front-height": `${front}px`,
      ...(typeof own === "number" ? { "--toast-height": `${own}px` } : null),
    };
  });

  const place: StackPlace = {
    index,
    isFrontmost: () => index() <= 0,
    isExpanded: () => context.isExpanded?.() ?? false,
    isExiting,
    isHidden: () => !isExiting() && index() >= maxVisibleToasts,
    style,
  };
  return place;
}
