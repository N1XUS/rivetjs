// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast-queue.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  ToastOptions as StatelyToastOptions,
  ToastQueue as ToastQueuePrimitive,
} from "@rivetjs/cdk/state/toast";

import { DEFAULT_EXIT_DURATION, DEFAULT_RAC_MAX_VISIBLE_TOAST, DEFAULT_TOAST_TIMEOUT } from "./constants.ts";
import { ExitAwareToastQueue } from "./exit-aware-queue.ts";
import type { ToastContentValue, ToastQueueOptions, ToastUpdateOptions } from "./types.ts";

/** The queue as a region takes it: the one of the cdk, not the `ToastQueue` around it. */
export type StatelyToastQueue<T extends object = ToastContentValue> = ToastQueuePrimitive<T>;

/** Holds toasts outside of any component, so that they can be shown from anywhere. Make it at module level. */
export class ToastQueue<T extends object = ToastContentValue> {
  /** The queue that does the work. */
  private queue: ExitAwareToastQueue<T>;
  /** How many toasts a provider of this queue shows at once, unless it says otherwise. */
  readonly maxVisibleToasts?: number;

  /** Makes a queue without any toasts. */
  constructor(options?: ToastQueueOptions) {
    this.maxVisibleToasts = options?.maxVisibleToasts;
    this.queue = new ExitAwareToastQueue<T>(
      {
        maxVisibleToasts: DEFAULT_RAC_MAX_VISIBLE_TOAST,
        wrapUpdate: options?.wrapUpdate,
        name: options?.name,
      },
      options?.exitDuration ?? DEFAULT_EXIT_DURATION,
    );
  }

  /** Shows a toast and returns its key. It closes by itself unless `timeout` is 0. */
  add(content: T, options?: StatelyToastOptions): string {
    return this.queue.add(content, { ...options, timeout: options?.timeout ?? DEFAULT_TOAST_TIMEOUT });
  }

  /** Dismisses one toast, which plays its exit animation. */
  close(key: string): void {
    this.queue.close(key);
  }

  /** Changes a toast in place, with its place in the stack. Returns false when the toast is gone. */
  update(key: string, content: T, options?: ToastUpdateOptions): boolean {
    return this.queue.updateToast(key, content, options);
  }

  /** Stops the countdown of every toast until `resumeAll`. */
  pauseAll(): void {
    this.queue.pauseAll();
  }

  /** Lets the countdowns go on after `pauseAll`. */
  resumeAll(): void {
    this.queue.resumeAll();
  }

  /** Dismisses all toasts. Each one plays its exit animation and calls its `onClose`. */
  clear(): void {
    this.queue.clear();
  }

  /** Calls `fn` with every change of the queue, until the returned function is called. */
  subscribe(fn: () => void): () => void {
    return this.queue.subscribe(fn);
  }

  /** The toasts that are there now, the newest first. */
  get visibleToasts() {
    return this.queue.visibleToasts;
  }

  /** The queue that a toast region takes. */
  getQueue(): ToastQueuePrimitive<T> {
    return this.queue;
  }

  /** Stops everything that is still running, for tests and hot reload. */
  destroy(): void {
    this.queue.destroy();
  }
}
