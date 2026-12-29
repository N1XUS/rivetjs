import { reducesMotion } from "../gestures/index.tsx";

/** Lets changes wait for their turn, see `createTurns`. */
export type Turns = ReturnType<typeof createTurns>;

/** Changes that come one after the other. Each element has one turn, and its last change counts. */
export function createTurns() {
  const timers = new Map<Element, ReturnType<typeof setTimeout>>();
  return {
    /** Tells whether a change of this element has not happened yet. */
    isWaiting: (element: Element): boolean => timers.has(element),

    /** Runs a change after `wait` ms, or at once without a wait or without motion. */
    run(element: Element, wait: number, change: () => void): void {
      clearTimeout(timers.get(element));
      timers.delete(element);
      if (wait <= 0 || reducesMotion()) return change();
      const timer = setTimeout(() => {
        timers.delete(element);
        change();
      }, wait);
      timers.set(element, timer);
    },

    /** Forgets all changes that have not happened yet. */
    destroy(): void {
      for (const timer of timers.values()) clearTimeout(timer);
    },
  };
}
