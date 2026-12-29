import type { SplitBillValue } from "@rivetjs/cdk/split-bill";
import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { SplitBillOwnProps } from "./bill-props.ts";
import { firstValue } from "./first-picture.ts";

/** What everybody pays, in one place, with a way to change it. */
export interface BillValue {
  /** What the app or we hold, `undefined` while nobody has decided anything. */
  given: () => SplitBillValue | undefined;
  /** What the bar shows. A resumed page has the one of the server here, also when somebody has come since. */
  shown: Signal<SplitBillValue>;
  /** What the bar begins with: the held value, or the same for everybody who was there from the start. */
  first: () => SplitBillValue | undefined;
  /** Stores a change of the bar, and tells the app. */
  store: (next: SplitBillValue) => void;
}

/** Creates the value of a bill, held by the app when it passes `value` and by the component otherwise. */
export function createBillValue(props: SplitBillOwnProps): BillValue {
  const own = signal<SplitBillValue | undefined>(untrack(() => props.defaultValue));
  /** Reads the value of the app, or ours. */
  const given = (): SplitBillValue | undefined => readGiven(props.value) ?? own();
  const shown = signal<SplitBillValue>(untrack(() => firstValue(props, given())));
  const value: BillValue = {
    given,
    shown,
    first() {
      const now = given();
      if (now) return now;
      const here = props.people.filter((person) => untrack(shown)[person.id] !== undefined);
      return here.length ? Object.fromEntries(here.map((person) => [person.id, 1])) : undefined;
    },
    store(next) {
      shown.set(next);
      storeGiven(
        untrack(() => props.value),
        own,
        next,
      );
      props.onChange?.(next);
    },
  };
  return value;
}
