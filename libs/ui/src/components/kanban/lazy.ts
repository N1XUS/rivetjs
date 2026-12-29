/** Loads a module at most once at a time, and again after a failure. */
export interface RetryableLoad<T> {
  /** Starts the load, or gives the one that runs or is done. */
  (): Promise<T>;
  /** Tells whether a load has started and not failed: it runs or is done. */
  pending(): boolean;
}

/** Wraps an `import()`. A failed one is forgotten, so the next event tries again instead of failing for good. */
export function retryableLoad<T>(load: () => Promise<T>): RetryableLoad<T> {
  let promise: Promise<T> | undefined;
  const get = (() =>
    (promise ??= load().catch((error: unknown) => {
      promise = undefined;
      throw error;
    }))) as RetryableLoad<T>;
  get.pending = () => promise !== undefined;
  return get;
}
