import type { MorphButtonStatus } from "@rivetjs/cdk/morph-button";

/** Follows the promise of a press, see `createWork`. */
export type Work = ReturnType<typeof createWork>;

/** Leads the button through the promise of a press. Every press has its number: an answer to an earlier one is thrown away. */
export function createWork(change: (status: MorphButtonStatus) => void) {
  let press = 0;
  /** The press whose answer came, after which the button goes on by itself. */
  let answered = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;

  return {
    /** Forgets the press: its answer and the next step do not come any more. */
    drop(): void {
      press++;
      clearTimeout(timer);
    },

    /** Waits for a promise. `onRejected` gets the reason before the button says that it failed. */
    follow(answer: PromiseLike<unknown>, onRejected: (reason: unknown) => void): void {
      const own = ++press;
      clearTimeout(timer);
      change("pending");
      answer.then(
        () => {
          if (own !== press) return;
          answered = own;
          change("done");
        },
        (reason: unknown) => {
          if (own !== press) return;
          onRejected(reason);
          change("failed");
        },
      );
    },

    /** Goes on to the next status after a while, unless the app says itself when the work is done. */
    goOn(next: MorphButtonStatus, wait: number): void {
      if (answered !== press) return;
      const own = press;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (own === press) change(next);
      }, wait);
    },
  };
}

/** Tells whether `onPress` gave something to wait for. */
export const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as Partial<PromiseLike<unknown>> | undefined)?.then === "function";
