// What a callback of the app came back with. A device answers late or not at all: a callback may return a promise, and the component says
// "asked" until it is settled. Without a promise the app says it by props.
import { signal } from "@rivetjs/reactivity";

export interface Answer<T> {
  /** What was asked and has no answer yet. */
  asked(): T | undefined;
  /** The last one failed. */
  isUnanswered(): boolean;
  /** Waits for what the callback returned. An earlier one does not count any more. */
  wait(value: T, result: unknown): void;
  clear(): void;
}

export function createAnswer<T>(): Answer<T> {
  const state = signal<{ asked?: T; isUnanswered?: boolean }>({});
  let turn = 0;
  const settle = (mine: number, isUnanswered: boolean): void => {
    if (mine === turn) state.set({ isUnanswered });
  };
  return {
    asked: () => state().asked,
    isUnanswered: () => state().isUnanswered ?? false,
    wait(value, result) {
      const mine = ++turn;
      if (!(result instanceof Promise)) return void state.set({});
      state.set({ asked: value });
      result.then(
        () => settle(mine, false),
        () => settle(mine, true),
      );
    },
    clear() {
      turn++;
      state.set({});
    },
  };
}
