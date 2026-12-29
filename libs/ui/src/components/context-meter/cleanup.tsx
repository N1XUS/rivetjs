import { signal, untrack } from "@rivetjs/reactivity";

/** How long "24K freed" is read before the usual words come back. */
const FREED_MS = 2200;

/** What the cleanup reads from the root and its app. */
interface CleanupSources {
  /** Tokens in use, before the cleanup and after it. */
  used: () => number;
  /** Whether the app is cleaning up by itself right now. */
  isCleaningByApp: () => boolean;
  /** The work of the app that makes room. */
  onCleanup: () => void | Promise<unknown>;
}

/** One cleanup after the other: whether it runs, and what the last one gave back. */
export interface Cleanup {
  /** Whether a cleanup runs, started by a person or by the app. */
  isRunning: () => boolean;
  /** Tokens the last one gave back, for as long as that is shown. */
  freed: () => number | undefined;
  /** Starts the work of the app, unless a cleanup is running. */
  start: () => void;
  /** Follows a start or an end, to count what was freed in between. */
  follow: (isRunning: boolean) => void;
  /** Stops the timer that takes the freed tokens away. */
  destroy: () => void;
}

/** Runs the cleanup of the app and counts the tokens that it gave back. */
export function createCleanup({ used, isCleaningByApp, onCleanup }: CleanupSources): Cleanup {
  const isWorking = signal(false);
  const freed = signal<number | undefined>(undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let usedBefore: number | undefined;

  /** Tells whether the app or our button has a cleanup running. */
  const isRunning = (): boolean => isWorking() || isCleaningByApp();

  /** Shows what a finished cleanup gave back, and hides it after a while. */
  const showFreed = (before: number): void => {
    const gain = before - used();
    if (gain <= 0) return;
    freed.set(gain);
    timer = setTimeout(() => freed.set(undefined), FREED_MS);
  };

  const cleanup: Cleanup = {
    isRunning,
    freed,
    start() {
      if (untrack(isRunning)) return;
      const work = onCleanup();
      if (!work) return;
      isWorking.set(true);
      /** Ends the work, whether it succeeded or not. */
      const end = (): void => void isWorking.set(false);
      work.then(end, end);
    },
    follow(isOn) {
      if (isOn) {
        clearTimeout(timer);
        usedBefore = used();
        freed.set(undefined);
      } else if (usedBefore !== undefined) {
        const before = usedBefore;
        usedBefore = undefined;
        showFreed(before);
      }
    },
    destroy: () => clearTimeout(timer),
  };
  return cleanup;
}
