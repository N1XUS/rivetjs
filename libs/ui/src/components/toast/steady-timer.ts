// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast-queue.ts (Apache-2.0, © 2025 NextUI Inc.; modified).

/** The time in milliseconds by a clock that nobody can set, unlike `Date.now()`. */
const now = (): number => globalThis.performance?.now() ?? Date.now();

/** A countdown that can be paused, for a toast that got a new timeout. It has the shape of the `Timer` of the cdk. */
export class SteadyTimer {
  /** The running timeout, missing while the countdown is paused or over. */
  private timerId: ReturnType<typeof setTimeout> | null = null;
  /** When the running timeout began. */
  private startTime = 0;
  /** What was left of the time when the running timeout began. */
  private remaining: number;
  /** What to do when the time is over. */
  private readonly callback: () => void;

  /** Makes a countdown that waits for `resume` or `reset`. */
  constructor(callback: () => void, delay: number) {
    this.callback = callback;
    this.remaining = delay;
  }

  /** Starts again with a new time. */
  reset(delay: number): void {
    this.pause();
    this.remaining = delay;
    this.resume();
  }

  /** Stops, and keeps what is left of the time. */
  pause(): void {
    if (this.timerId === null) return;
    clearTimeout(this.timerId);
    this.timerId = null;
    this.remaining -= now() - this.startTime;
  }

  /** Goes on with what is left of the time. */
  resume(): void {
    if (this.remaining <= 0 || this.timerId !== null) return;
    this.startTime = now();
    this.timerId = setTimeout(() => {
      this.timerId = null;
      this.remaining = 0;
      this.callback();
    }, this.remaining);
  }
}
