/** What the app says about a code after it was asked. */
export type PromoAnswer =
  | {
      status: "accepted";
      /** What the code takes off, in the smallest unit of the currency. */
      amount?: number;
      /** Names the discount row in the bill. @default the code */
      label?: string;
    }
  | {
      status: "refused";
      /** Tells the person why the code does not work. */
      reason: string;
    }
  | {
      status: "waiting";
      /** Tells the person what is still missing before the code works. */
      reason: string;
    };

/** The answer for a code that works, with what it takes off. */
export type PromoAccepted = Extract<PromoAnswer, { status: "accepted" }>;

/** Where the pill stands on its way from closed to accepted. */
export type PromoState = "idle" | "editing" | "checking" | "accepted";

/** Why there is a note under the field: an answer of the app, or none at all. */
export type PromoNoteKind = "refused" | "waiting" | "failed";

/** What `onApply` may return. Nothing means that the answer is read from `answer`. */
export type PromoReply = PromoAnswer | null | undefined | void;

/** What an app passes to `attachPromoCode` to decide about codes and hear about changes. */
export interface PromoCodeOptions {
  /** The answer to use when `onApply` returns nothing. */
  answer?: PromoAnswer | null;
  /** Decides about a code, once per try. A rejected promise keeps the code for another try. */
  onApply: (code: string) => PromoReply | Promise<PromoReply>;
  /** Called when the code is taken away. A rejected promise brings it back. */
  onRemove?: (code: string) => unknown;
  /** Reports a new answer, or `null` when typing or removing made the last one worthless. */
  onAnswer?: (code: string, answer: PromoAnswer | null) => void;
  /** Reports each step of the pill, so an app can react to it. */
  onStateChange?: (state: PromoState) => void;
  /** Reports the reason shown under the field, or `null` when it is gone. */
  onNote?: (kind: PromoNoteKind | null, reason: string) => void;
  /** Makes a code of what is typed or pasted. @default capitals, without spaces */
  normalize?: (text: string) => string;
  /** Writes the amount of the discount row as text, with its currency. */
  formatAmount?: (amount: number) => string;
  /** Decimal separator of the amounts, needed to roll their digits. @default "." */
  decimal?: string;
  /** Turns off the haptic ticks for accepted and refused codes. */
  isSilent?: boolean;
  /** Keeps people from opening, asking and removing. `show` still works. */
  isDisabled?: boolean;
  /** Pass `false` and call `handle` yourself, so that handlers of the app run first. @default true */
  isListening?: boolean;
  /** Announced to screen readers while a code is being checked. */
  checkingText: string;
  /** Announced to screen readers for an accepted code. `amount` is formatted, or empty. */
  acceptedText: (code: string, amount: string) => string;
  /** Announced to screen readers after the code was taken away. */
  removedText: string;
  /** Shown under the field when `onApply` brought no answer. */
  failedText: (error: unknown) => string;
  /** Shown under the field when `onRemove` failed and the code came back. */
  removeFailedText: (error: unknown) => string;
}

/** Drives an attached pill from code, and lets go of it. */
export interface PromoCodeController {
  /** Where the pill stands at this moment. */
  readonly state: PromoState;
  /** Takes a `focusin`, `focusout`, `input`, `keydown` or `click` event when `isListening` is `false`. */
  handle(event: Event): void;
  /** Opens the pill and moves the focus into the field. */
  open(): void;
  /** Asks about `code`, or about what is in the field. Ignored while another code is checked. */
  apply(code?: string): void;
  /** Takes the accepted code away and closes the pill. */
  remove(): void;
  /** Shows an answer the app came to by itself, without calling any callback. */
  show(code: string, answer: PromoAnswer | null): void;
  /** Changes an amount that depends on the code, in step with the others. */
  line(element: HTMLElement, text: string, value: number): void;
  /** Stops all motion and timers and removes the listeners. */
  destroy(): void;
}
