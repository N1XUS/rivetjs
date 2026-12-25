// One value of a thing that is slow and sometimes does not answer: a lamp, a blind, a lock, a thermostat.
// Three facts, never mixed: what is true (`value`), what was asked and is not true yet (`asked`), and whether the last request got
// no answer (`isUnanswered`). Every control of the home set takes these three; this keeps them for an app that has nothing of its own.
import { batch, signal, untrack } from "@rivetjs/reactivity";

/** What a control of the home set shows. Plain data: a server can send it. */
export interface DeviceState<T> {
  /** What is true. */
  value: T;
  /** What was asked and has not happened yet. Left out when nothing is on its way. */
  asked?: T;
  /** The last request got no answer. `value` is still what is true. */
  isUnanswered?: boolean;
}

/** `"asked"`: pale. `"ok"`: full. `"unanswered"`: red, with a reason and another try. */
export type DeviceFace = "ok" | "asked" | "unanswered";

/** Two values that mean the same. Objects are compared by what is in them. */
export const isSameValue = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) || (typeof a === "object" && typeof b === "object" && a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b));

/** Which of the three faces a control wears. A new request hides the failure of the one before. */
export const deviceFace = <T>(state: DeviceState<T>): DeviceFace =>
  state.asked !== undefined && !isSameValue(state.asked, state.value) ? "asked" : state.isUnanswered ? "unanswered" : "ok";

/** Where a control stands: what was asked, else what is true. */
export const wantedOf = <T>(state: DeviceState<T>): T => (state.asked === undefined ? state.value : state.asked);

export interface DeviceOptions<T> {
  /** What is true now. */
  value: T;
  /**
   * Talks to the device. Resolve when it did what was asked, with what is true now if that is something else; reject when it did not.
   * One request at a time: while one is on its way only the newest of the later ones is kept.
   */
  send: (value: T, signal: AbortSignal) => Promise<T | void>;
  /** No answer after this many milliseconds counts as none. @default 10000 */
  timeout?: number;
}

export interface Device<T> {
  readonly value: () => T;
  readonly asked: () => T | undefined;
  readonly isUnanswered: () => boolean;
  /** All three at once, for a control that takes them together. */
  readonly state: () => DeviceState<T>;
  /** What was asked, else what is true. */
  readonly wanted: () => T;
  /** Asks for a value. Resolves with `true` when the device did the last thing it was asked, with `false` when it did not answer. */
  ask(value: T): Promise<boolean>;
  /** Asks once more for what got no answer. */
  retry(): Promise<boolean>;
  /** The device said by itself what is true: somebody used the switch on the wall. */
  report(value: T): void;
}

/** Keeps what is true, what was asked and what got no answer for one device. `send` is yours. */
export function createDevice<T>(options: DeviceOptions<T>): Device<T> {
  const value = signal<T>(options.value);
  const asked = signal<T | undefined>(undefined);
  const isUnanswered = signal(false);
  let running: Promise<boolean> | undefined;
  /** The newest wish that has not been sent. */
  let next: { value: T } | undefined;
  let lost: { value: T } | undefined;
  /** On its way right now. */
  let sent: { value: T } | undefined;

  const once = async (wish: T): Promise<T> => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const answer = Promise.resolve()
      .then(() => options.send(wish, abort.signal))
      .then((is) => (is === undefined ? wish : (is as T)));
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error("No answer"));
        abort.abort();
      }, options.timeout ?? 10_000);
    });
    let isLate = false;
    answer.then(
      (is) => {
        // It did it after all, and nothing newer is on its way.
        if (!isLate || running) return;
        value.set(is);
        lost = undefined;
        isUnanswered.set(false);
      },
      () => {},
    );
    try {
      return await Promise.race([answer, late]);
    } catch (error) {
      isLate = true;
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
  const run = async (): Promise<boolean> => {
    let isOk = true;
    while (next) {
      const wish = next.value;
      sent = next;
      next = undefined;
      try {
        value.set(await once(wish));
        isOk = true;
      } catch {
        isOk = false;
        lost = { value: wish };
      }
    }
    running = sent = undefined;
    if (isOk) lost = undefined;
    batch(() => {
      asked.set(undefined);
      isUnanswered.set(!isOk);
    });
    return isOk;
  };

  const self: Device<T> = {
    // Readers, not the signals: a control that is given a signal writes into it, and what is true is not for a control to say.
    value: () => value(),
    asked: () => asked(),
    isUnanswered: () => isUnanswered(),
    state: () => {
      const wish = asked();
      return { value: value(), ...(wish === undefined ? {} : { asked: wish }), ...(isUnanswered() ? { isUnanswered: true } : {}) };
    },
    wanted: () => {
      const wish = asked();
      return wish === undefined ? value() : wish;
    },
    ask(wish) {
      isUnanswered.set(false);
      if (!running && isSameValue(wish, untrack(value))) {
        lost = undefined;
        return Promise.resolve(true);
      }
      asked.set(wish);
      next = sent && isSameValue(sent.value, wish) ? undefined : { value: wish };
      return (running ??= run());
    },
    retry: () => (lost ? self.ask(lost.value) : (running ?? Promise.resolve(true))),
    report(is) {
      value.set(is);
      if (!running) isUnanswered.set(false);
      else if (isSameValue(untrack(asked), is)) asked.set(undefined);
    },
  };
  return self;
}
