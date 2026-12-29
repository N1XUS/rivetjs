import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { PaymentCardOwnProps } from "./card-props.ts";
import type { PaymentCardWords } from "./labels.ts";
import type { CardMessage } from "./message.tsx";

/** An answer that comes at once would only flash, so the button waits at least so many milliseconds. */
const LEAST_WAIT = 450;

/** Whether the card is frozen, and the question to the app about it. */
export interface CardFreezing {
  /** The value of the app, or our own. */
  isFrozen: () => boolean;
  /** Whether the app is asked right now. */
  isBusy: () => boolean;
  /** Asks the app to freeze or unfreeze the card. The value changes only after its answer. */
  toggle: () => Promise<void>;
}

/** Creates the freezing of a card from the live props of the root. */
export function createFreezing(
  props: Pick<PaymentCardOwnProps, "defaultFrozen" | "isFrozen" | "onFreezeChange">,
  words: PaymentCardWords,
  message: CardMessage,
): CardFreezing {
  const own = signal(untrack(() => props.defaultFrozen ?? false));
  const isBusy = signal(false);

  /** Waits for the app, if it gives a promise. */
  const askApp = async (next: boolean): Promise<void> => {
    const answer = props.onFreezeChange?.(next);
    if (!(answer instanceof Promise)) return;
    isBusy.set(true);
    await Promise.all([answer, new Promise((resolve) => setTimeout(resolve, LEAST_WAIT))]);
  };

  const freezing: CardFreezing = {
    isFrozen: () => readGiven(props.isFrozen) ?? own(),
    isBusy,
    async toggle() {
      if (untrack(isBusy)) return;
      const next = !untrack(freezing.isFrozen);
      try {
        await askApp(next);
        storeGiven(
          untrack(() => props.isFrozen),
          own,
          next,
        );
        message.say(untrack(() => words(next ? "frozen" : "unfrozen")));
      } catch {
        message.show(untrack(() => words(next ? "notFrozen" : "notUnfrozen")));
      } finally {
        isBusy.set(false);
      }
    },
  };
  return freezing;
}
