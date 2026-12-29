import type { Signal } from "@rivetjs/reactivity";

/** A prop as a plain value, an accessor or a two-way Signal. */
export type Given<T> = T | Signal<T> | (() => T);

/** Reads a prop, whichever way it was given. Tracked, so call it where the value is used. */
export const readGiven = <T>(given: Given<T>): T => (typeof given === "function" ? (given as () => T)() : given);

/** Writes to a prop when the app gave a Signal for it. A value or an accessor is moved by the app itself. */
export const writeGiven = <T>(given: Given<T> | undefined, next: T): void => {
  if (typeof given === "function" && "set" in given) given.set(next);
};

/** Stores a change where the value lives: in our own Signal when the app gave nothing, else in the Signal of the app. */
export const storeGiven = <T>(given: Given<T> | undefined, own: Signal<T>, next: T): void => {
  if (given === undefined) own.set(next);
  else writeGiven(given, next);
};
