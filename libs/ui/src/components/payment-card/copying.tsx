import { clearCopyStatus, copyWithStatus } from "@rivetjs/cdk/clipboard";
import type { CopyStatus } from "@rivetjs/cdk/clipboard";
import { signal, untrack } from "@rivetjs/reactivity";

import type { PaymentCardWords } from "./labels.ts";
import { MESSAGE } from "./message.tsx";
import type { CardMessage } from "./message.tsx";

/** One text to copy, and where to show how it went. */
export interface CopyRequest {
  /** The button that shows how it went. */
  owner: HTMLElement;
  /** Tells the detail from others. */
  key: string;
  /** Its name, for the message. */
  name: string;
  /** What goes into the clipboard. */
  text: string;
}

/** Copies details, and remembers for a moment which one it was. */
export interface CardCopying {
  /** How the last copy of a detail went, for a moment. */
  statusOf: (key: string) => CopyStatus | undefined;
  /** Copies a text and says how it went. */
  copy: (request: CopyRequest) => void;
  /** Takes the tick away before its time. */
  forget: () => void;
  /** Stops the timers of all details in the card. */
  destroy: (root: HTMLElement | null | undefined) => void;
}

/** The last detail that was copied. */
interface LastCopy {
  /** Names the detail in the card. */
  key: string;
  /** Whether it is in the clipboard now. */
  status: CopyStatus;
}

/** Creates the copying for one card. */
export function createCopying(words: PaymentCardWords, message: CardMessage): CardCopying {
  const last = signal<LastCopy | null>(null);
  const copying: CardCopying = {
    statusOf(key) {
      const now = last();
      return now?.key === key ? now.status : undefined;
    },
    copy({ owner, key, name, text }) {
      /** Shows how it went. Without a status the moment is over. */
      const onStatus = (status: CopyStatus | undefined): void => {
        if (status) {
          last.set({ key, status });
          message.show(untrack(() => (status === "copied" ? words("copied")(name) : words("notCopied"))));
        } else if (untrack(last)?.key === key) last.set(null);
      };
      void copyWithStatus(owner, { text, copiedFor: MESSAGE, refusedFor: MESSAGE, onStatus });
    },
    forget: () => last.set(null),
    destroy(root) {
      if (!root) return;
      for (const owner of [root, ...root.querySelectorAll("[data-card-detail]")]) clearCopyStatus(owner);
    },
  };
  return copying;
}
