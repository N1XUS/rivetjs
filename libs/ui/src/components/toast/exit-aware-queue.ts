// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast-queue.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ToastQueue as ToastQueuePrimitive } from "@rivetjs/cdk/state/toast";
import type {
  QueuedToast,
  Timer,
  ToastAction,
  ToastOptions,
  ToastStateProps,
} from "@rivetjs/cdk/state/toast";

import { DEFAULT_EXIT_DURATION } from "./constants.ts";
import { SteadyTimer } from "./steady-timer.ts";
import type { ToastUpdateOptions } from "./types.ts";

/** The part of the cdk queue that is private there and that an update in place needs. */
interface ChangePublisher {
  /** Hands the present toasts to everybody who listens. */
  updateVisibleToasts(action: ToastAction): void;
}

/** Every queue that is still in use. Weak, so that a queue made by a component or a request can be collected. */
const exitAwareQueues = new Set<WeakRef<ExitAwareToastQueue<object>>>();

/** A cdk queue that keeps closing toasts for their exit, changes toasts in place and pauses all countdowns in one place. */
export class ExitAwareToastQueue<T extends object> extends ToastQueuePrimitive<T> {
  /** How long a closing toast stays when no element holds it. */
  private readonly exitDuration: number;
  /** The closing toasts with the timeout that removes them, `null` once an element holds the toast. */
  private exitTimers = new Map<string, ReturnType<typeof setTimeout> | null>();
  /** The closing toasts for others to read: a new set with each change. */
  private exitingSnapshot: ReadonlySet<string> = new Set();
  /** Who wants to know when a toast starts or ends its exit. */
  private exitSubscriptions = new Set<() => void>();
  /** Why the countdowns wait. They go on when the last reason is gone. */
  private suspensions = new Set<string>();
  /** Set while `clear()` closes all toasts, so that subscribers hear of it once. */
  private isBatchingExits = false;

  /** Makes a queue and enters it into the list that `exitAwareQueueOf` looks through. */
  constructor(options: ToastStateProps, exitDuration: number = DEFAULT_EXIT_DURATION) {
    super(options);
    this.exitDuration = exitDuration;
    exitAwareQueues.add(new WeakRef(this as unknown as ExitAwareToastQueue<object>));
  }

  /** Stops all countdowns for a reason, which counts once however often it is given. */
  suspendTimers(reason: string): void {
    const isFirst = this.suspensions.size === 0;
    this.suspensions.add(reason);
    if (isFirst) super.pauseAll();
  }

  /** Takes a reason back, and lets the countdowns go on when it was the last one or there was none. */
  resumeTimers(reason: string): void {
    this.suspensions.delete(reason);
    if (this.suspensions.size === 0) super.resumeAll();
  }

  /** Stops all countdowns because the app asked for it. */
  override pauseAll(): void {
    this.suspendTimers("external");
  }

  /** Lets the countdowns go on, as far as the app is concerned. */
  override resumeAll(): void {
    this.resumeTimers("external");
  }

  /** Adds a toast in front of the others and returns its key. */
  override add(content: T, options?: ToastOptions): string {
    const key = super.add(content, options);
    this.holdWhileSuspended(this.find(key)?.timer);
    return key;
  }

  /**
   * Changes a toast in place: same key, same element, same place in the stack. Returns false when the toast is gone or on its way
   * out.
   */
  updateToast(key: string, content: T, options?: ToastUpdateOptions): boolean {
    const toast = this.exitTimers.has(key) ? undefined : this.find(key);
    if (!toast) return false;
    toast.content = content;
    if (options && "onClose" in options) toast.onClose = options.onClose;
    if (options?.timeout !== undefined) this.restartCountdown(toast, options.timeout);
    this.publishChange();
    return true;
  }

  /** The keys of the toasts that play their exit animation. */
  getExitingKeys = (): ReadonlySet<string> => this.exitingSnapshot;

  /** Calls `fn` whenever a toast starts or ends its exit, until the returned function is called. */
  subscribeExiting = (fn: () => void): (() => void) => {
    this.exitSubscriptions.add(fn);
    return () => {
      this.exitSubscriptions.delete(fn);
    };
  };

  /**
   * Lets an element decide when its closing toast goes: it stays until `finishExit`. Returns false when the toast is not closing or
   * is already held.
   */
  holdExit(key: string): boolean {
    const timer = this.exitTimers.get(key);
    if (timer == null) return false;
    clearTimeout(timer);
    this.exitTimers.set(key, null);
    return true;
  }

  /** Removes a closing toast now, because its exit animation ended or nobody reported that in time. */
  finishExit(key: string): void {
    const timer = this.exitTimers.get(key);
    if (timer === undefined) return;
    if (timer !== null) clearTimeout(timer);
    // First the list of closing toasts, then the queue: nobody sees a toast that is closing and already gone.
    this.exitTimers.delete(key);
    this.exitingSnapshot = new Set(this.exitTimers.keys());
    super.close(key);
    if (!this.isBatchingExits) this.publishExits();
  }

  /** Dismisses a toast: `onClose` is called now, the toast itself goes after its exit animation. */
  override close(key: string): void {
    const toast = this.find(key);
    if (!toast || this.exitTimers.has(key)) return;
    if (!this.canAnimateExit()) {
      super.close(key);
      return;
    }
    // Taken off the toast, or removing it later would call it a second time.
    const { onClose } = toast;
    toast.onClose = undefined;
    this.exitTimers.set(
      key,
      setTimeout(() => this.finishExit(key), this.exitDuration),
    );
    if (!this.isBatchingExits) this.publishExits();
    onClose?.();
  }

  /** Dismisses all toasts. Each one plays its exit and calls its `onClose`, subscribers hear of it once. */
  override clear(): void {
    this.isBatchingExits = true;
    try {
      for (const toast of [...this.visibleToasts]) this.close(toast.key);
    } finally {
      this.isBatchingExits = false;
      this.publishExits();
    }
  }

  /** Stops everything that is still running, for tests and hot reload. The queue can be used again. */
  destroy(): void {
    for (const timer of this.exitTimers.values()) if (timer !== null) clearTimeout(timer);
    this.exitTimers.clear();
    this.exitingSnapshot = new Set();
    this.exitSubscriptions.clear();
    this.suspensions.clear();
    for (const toast of this.visibleToasts) toast.timer?.pause();
  }

  /** Looks up a toast that is still there, closing or not. */
  private find(key: string): QueuedToast<T> | undefined {
    return this.visibleToasts.find((toast) => toast.key === key);
  }

  /** Whether an exit can be seen at all: in a browser, with time for it, and motion allowed. */
  private canAnimateExit(): boolean {
    if (this.exitDuration <= 0 || typeof window === "undefined") return false;
    return !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  }

  /** Keeps a countdown from starting while the queue is suspended: a toast starts its own when it comes onto the page. */
  private holdWhileSuspended(timer: Timer | undefined): void {
    if (!timer) return;
    const resume = timer.resume.bind(timer);
    timer.resume = () => {
      if (this.suspensions.size === 0) resume();
    };
  }

  /** Gives a toast a new countdown. A new timer is what makes the element start it. */
  private restartCountdown(toast: QueuedToast<T>, timeout: number): void {
    toast.timer?.pause();
    toast.timeout = timeout;
    const timer = timeout > 0 ? new SteadyTimer(() => this.close(toast.key), timeout) : undefined;
    toast.timer = timer as unknown as Timer | undefined;
    this.holdWhileSuspended(toast.timer);
  }

  /** Tells the region that a toast has new content. The cdk has no action for that, and its method is private there. */
  private publishChange(): void {
    (this as unknown as ChangePublisher).updateVisibleToasts("add");
  }

  /** Makes the present list of closing toasts readable and tells the subscribers. */
  private publishExits(): void {
    this.exitingSnapshot = new Set(this.exitTimers.keys());
    for (const fn of this.exitSubscriptions) fn();
  }
}

/**
 * Finds the queue behind a region by its list of toasts, which a region has and shares with its queue. `null` for a queue of the
 * cdk itself, whose toasts go without an exit.
 * @internal
 */
export const exitAwareQueueOf = <T extends object>(
  visibleToasts: readonly unknown[],
): ExitAwareToastQueue<T> | null => {
  for (const ref of exitAwareQueues) {
    const queue = ref.deref();
    if (!queue) exitAwareQueues.delete(ref);
    else if (queue.visibleToasts === visibleToasts) return queue as unknown as ExitAwareToastQueue<T>;
  }
  return null;
};
