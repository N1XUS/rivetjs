import { signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

/** So long a message stays, in milliseconds. */
export const MESSAGE = 1900;

/** The short messages of a card, for the eye and for a screen reader. */
export interface CardMessage {
  /** What stands under the card for a moment, else empty. */
  seen: Signal<string>;
  /** What a screen reader says. */
  said: Signal<string>;
  /** Shows a message under the card for a moment, and says it. */
  show: (text: string) => void;
  /** Says something that can be seen on the card anyway. */
  say: (text: string) => void;
  /** Forgets the end of the last message. */
  destroy: () => void;
}

/** Creates the messages of one card. */
export function createMessage(): CardMessage {
  const seen = signal("");
  const said = signal("");
  let ending: ReturnType<typeof setTimeout> | undefined;

  /** Writes both texts, and empties them after a while. */
  const write = (visible: string, spoken: string): void => {
    clearTimeout(ending);
    said.set(spoken);
    seen.set(visible);
    ending = setTimeout(() => {
      seen.set("");
      said.set("");
    }, MESSAGE);
  };

  const message: CardMessage = {
    seen,
    said,
    show: (text) => write(text, text),
    say: (text) => write("", text),
    destroy: () => clearTimeout(ending),
  };
  return message;
}
