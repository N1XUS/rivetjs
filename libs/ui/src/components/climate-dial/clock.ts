import { hourOf } from "@rivetjs/cdk/day-plan";
import { batch, signal } from "@rivetjs/reactivity";

/** The clock of the device, for a thermostat that gets no `time`. */
export interface Clock {
  /** The hour of the day, 17.5, or nothing before the clock runs. */
  hour: () => number | undefined;
  /** Starts it once. `whenKnown` runs in the same step as the first hour. */
  start: (whenKnown: () => void) => void;
  /** Stops it for good, when the thermostat is taken away. */
  destroy: () => void;
}

/** A clock that stands still until a plan needs it. The server has no idea of the hour of a visitor. */
export function createClock(): Clock {
  const hour = signal<number | undefined>(undefined);
  let timer: ReturnType<typeof setInterval> | undefined;
  /** Writes down what the clock of the device says. */
  const read = (): void => void hour.set(hourOf(new Date()));

  return {
    hour,
    start(whenKnown) {
      if (timer) return;
      batch(() => {
        read();
        whenKnown();
      });
      timer = setInterval(read, 60_000);
    },
    destroy: () => clearInterval(timer),
  } satisfies Clock;
}
