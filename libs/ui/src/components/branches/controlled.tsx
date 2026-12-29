import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

/** A value that the app holds, or that we hold when the app does not. */
export interface ControlledState<T> {
  /** The value as it is now, wherever it is held. */
  value: () => T;
  /** Writes ours, or the Signal of the app. A fixed value is left alone. */
  set: (next: T) => void;
}

/** Follows a prop of the app, or holds the value itself while the prop is not given. */
export function createControlled<T>(prop: () => Given<T> | undefined, initial: T): ControlledState<T> {
  const own = signal<T>(initial);
  const state: ControlledState<T> = {
    value() {
      // Not `??`: `null` is a value here, for "no commit is open".
      const given = readGiven(prop());
      return given === undefined ? own() : given;
    },
    set: (next) => storeGiven(untrack(prop), own, next),
  };
  return state;
}
