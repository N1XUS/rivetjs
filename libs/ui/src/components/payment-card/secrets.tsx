import { settleDigits } from "@rivetjs/cdk/payment-card";
import { stopTextSwap, swapText } from "@rivetjs/cdk/text-transition";
import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { PaymentCardDetails, PaymentCardOwnProps, PaymentCardReveal } from "./card-props.ts";
import type { PaymentCardWords } from "./labels.ts";
import type { CardMessage } from "./message.tsx";
import type { FindPiece } from "./pieces.ts";
import type { PrintedNumbers } from "./printed.ts";

/** The number and the code, which are in the page only while the back is seen. */
export interface CardSecrets {
  /** How far the details are. */
  reveal: Signal<PaymentCardReveal>;
  /** The details while they are shown, else `null`. */
  details: Signal<PaymentCardDetails | null>;
  /** Asks the app for the details, unless they are there or on their way. */
  ask: () => Promise<void>;
  /** Takes the details out of the page, and ignores an answer that is still to come. */
  forget: () => void;
  /** Ignores an answer that comes after the card is gone. */
  destroy: () => void;
}

/** What the secrets need from the rest of the card. */
interface SecretsNeeds {
  /** The live props of the root. */
  props: Pick<PaymentCardOwnProps, "onReveal" | "onRevealChange">;
  /** Finds the texts for the number and the code. */
  find: FindPiece;
  /** The words of the app, or ours. */
  words: PaymentCardWords;
  /** How the number and the code look. */
  printed: PrintedNumbers;
  /** Says when the details have come. */
  message: CardMessage;
}

/** Asks for the number and the code, writes them into the page, and takes them away again. */
export function createSecrets({ props, find, words, printed, message }: SecretsNeeds): CardSecrets {
  const reveal = signal<PaymentCardReveal>("hidden");
  const details = signal<PaymentCardDetails | null>(null);
  let request = 0;

  /** Changes how far the details are, and tells the app. */
  const setReveal = (next: PaymentCardReveal): void => {
    if (untrack(reveal) === next) return;
    reveal.set(next);
    props.onRevealChange?.(next);
  };

  /** Writes number and code. `isInstant`: without digits that run. */
  const writeNumbers = (number: string, code: string, isInstant?: boolean): void => {
    const [numberText, codeText] = [find("digits"), find("code")];
    if (numberText) {
      stopTextSwap(numberText);
      settleDigits(numberText, number, isInstant);
    }
    if (codeText) settleDigits(codeText, code, isInstant);
  };

  /** Changes the text in place of the number, letter by letter. */
  const swapNumber = (text: string): void => {
    const number = find("digits");
    if (number) swapText(number, text);
  };

  /** Shows what the app has handed over. */
  const show = (next: PaymentCardDetails): void => {
    details.set(next);
    setReveal("shown");
    writeNumbers(
      untrack(() => printed.grouped(next.number)),
      next.code,
    );
    message.say(untrack(() => words("revealed")));
  };

  /** Says in place of the number that nothing came. A press on it asks again. */
  const fail = (): void => {
    const text = untrack(() => words("notRevealed"));
    setReveal("failed");
    swapNumber(text);
    message.say(text);
  };

  const secrets: CardSecrets = {
    reveal,
    details,
    async ask() {
      const load = untrack(() => props.onReveal);
      const now = untrack(reveal);
      if (!load || now === "loading" || now === "shown") return;
      const mine = ++request;
      if (now === "failed") swapNumber(untrack(printed.mask));
      setReveal("loading");
      try {
        const next = await load();
        if (mine === request) show(next);
      } catch {
        if (mine === request) fail();
      }
    },
    forget() {
      request++;
      setReveal("hidden");
      details.set(null);
      writeNumbers(untrack(printed.mask), untrack(printed.hiddenCode), true);
    },
    destroy: () => void request++,
  };
  return secrets;
}
