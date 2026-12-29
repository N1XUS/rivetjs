// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { getOwnerDocument, getOwnerWindow } from "@rivetjs/cdk/dom";
import { effect, onCleanup, signal, untrack } from "@rivetjs/reactivity";

import type { ToastContextValue } from "./context.ts";
import type { ExitAwareToastQueue } from "./exit-aware-queue.ts";

/** The queue of a region, `null` for a queue of the cdk itself: that one knows neither exits nor reasons to wait. */
type RegionQueue = ExitAwareToastQueue<object> | null;

const NO_KEYS: ReadonlySet<string> = new Set();

/** Follows which toasts play their exit animation. */
export function watchExits(queue: RegionQueue): () => ReadonlySet<string> {
  const exitingKeys = signal(queue ? queue.getExitingKeys() : NO_KEYS);
  if (queue) onCleanup(queue.subscribeExiting(() => exitingKeys.set(queue.getExitingKeys())));
  return exitingKeys;
}

/** Follows whether the window is as narrow as a phone. */
export function watchMobile(): () => boolean {
  // The region is only made in a browser, but the compiler wants no bare `window` in a component.
  const view = getOwnerWindow() as Window | undefined;
  const query = view?.matchMedia?.("(max-width: 768px)");
  const isMobile = signal(query?.matches ?? false);
  if (query) {
    /** Follows the window, also when a phone is turned. */
    const onChange = () => isMobile.set(query.matches);
    query.addEventListener?.("change", onChange);
    onCleanup(() => query.removeEventListener?.("change", onChange));
  }
  return isMobile;
}

/** Stops the countdowns while somebody uses the stack. A stack that the app keeps open does not count. */
export function pauseWhileInUse(queue: RegionQueue, isInUse: () => boolean): void {
  effect(() => {
    if (!queue || !isInUse()) return;
    untrack(() => queue.suspendTimers("interaction"));
    onCleanup(() => queue.resumeTimers("interaction"));
  });
}

/** Stops the countdowns while the page is in the background, where nobody would see the toasts. */
export function pauseWhilePageIsHidden(queue: RegionQueue): void {
  const page = getOwnerDocument() as Document | undefined;
  if (!page || !queue) return;
  /** Stops or goes on, depending on whether the page can be seen. */
  const onChange = (): void => {
    if (page.hidden) queue.suspendTimers("visibility");
    else queue.resumeTimers("visibility");
  };
  page.addEventListener("visibilitychange", onChange);
  onCleanup(() => {
    page.removeEventListener("visibilitychange", onChange);
    queue.resumeTimers("visibility");
  });
}

/** The heights of the toasts, with a way to store and to forget one. */
type ToastHeights = Required<
  Pick<ToastContextValue, "heightsByKey" | "onToastHeightChange" | "onToastHeightRemove">
>;

/** Keeps the height of every toast, for the others to make room. */
export function createToastHeights(): ToastHeights {
  const heights = signal<Record<string, number>>({});
  const stored: ToastHeights = {
    heightsByKey: heights,
    onToastHeightChange(key, height) {
      const before = untrack(heights);
      if (before[key] !== height) heights.set({ ...before, [key]: height });
    },
    onToastHeightRemove(key) {
      const { [key]: removed, ...others } = untrack(heights);
      if (removed !== undefined) heights.set(others);
    },
  };
  return stored;
}

/**
 * Removes a closing toast when the animations of its element end. The exit starts with the next frame. Without any animation, for
 * example without our stylesheet, the timeout of the queue removes the toast.
 */
export function finishExitWithElement(
  queue: ExitAwareToastQueue<object>,
  key: string,
  element: HTMLElement,
): void {
  element.ownerDocument.defaultView?.requestAnimationFrame?.(() => {
    const running = element.getAnimations?.({ subtree: true }) ?? [];
    if (!running.length || !queue.holdExit(key)) return;
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => queue.finishExit(key));
  });
}
