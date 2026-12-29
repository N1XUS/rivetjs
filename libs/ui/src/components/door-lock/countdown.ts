import { batch, signal } from "@rivetjs/reactivity";

/** A timer may be a little early: that is not one more second. */
const EARLY = 100;

/** The clock of an open door. */
export interface Countdown {
  /** Seconds that are left, 0 when no time runs. */
  seconds: () => number;
  /** Milliseconds until the time is over. */
  timeLeft: () => number;
  /** Starts to count from this many seconds. With 0 it only ends the last count. */
  start: (seconds: number) => void;
  /** Stops the clock without telling anybody. */
  stop: () => void;
}

/** Counts the seconds an open door has left before it locks itself. */
export function createCountdown(onEnd: () => void): Countdown {
  const seconds = signal(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  let endsAt = 0;

  /** Milliseconds until the time is over. */
  const timeLeft = (): number => endsAt - performance.now();

  /** Shows the seconds that are left, or ends the count. */
  const count = (): void => {
    const left = Math.ceil((timeLeft() - EARLY) / 1000);
    if (left > 0) {
      seconds.set(left);
      return;
    }
    clearInterval(timer);
    batch(() => {
      seconds.set(0);
      onEnd();
    });
  };

  const countdown: Countdown = {
    seconds,
    timeLeft,
    start(time) {
      clearInterval(timer);
      seconds.set(time);
      if (!time) return;
      endsAt = performance.now() + time * 1000;
      timer = setInterval(count, 1000);
    },
    stop: () => clearInterval(timer),
  };
  return countdown;
}
