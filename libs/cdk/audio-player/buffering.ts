import { signal } from "@rivetjs/reactivity";

/** Waiting for data for less than this many milliseconds is not shown. */
const SHOW_DELAY = 250;

/** Whether the sound waits for data, told only when it takes a moment. */
export interface Buffering {
  /** Whether to show that the sound waits. Tracked. */
  isShown: () => boolean;
  /** The sound has to wait: shown if it still does a moment later. */
  start: () => void;
  /** Shows it at once, for a press that asked to load again. */
  showNow: () => void;
  /** The data is there, or nobody waits for it any more. */
  stop: () => void;
}

/** Creates the state of waiting for data. */
export function createBuffering(): Buffering {
  const isShown = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const buffering: Buffering = {
    isShown,
    start() {
      clearTimeout(timer);
      timer = setTimeout(buffering.showNow, SHOW_DELAY);
    },
    showNow: () => isShown.set(true),
    stop() {
      clearTimeout(timer);
      isShown.set(false);
    },
  };
  return buffering;
}
