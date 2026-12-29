import type { Given } from "../../utils/given.ts";
import type { PaymentCardLabels } from "./labels.ts";

/** What only the bank knows. */
export interface PaymentCardDetails {
  /** The long number of the card, with or without spaces. */
  number: string;
  /** The code beside the signature. */
  code: string;
}

/** The details a card knows by itself. */
export type PaymentCardField = "number" | "holder" | "expiry" | "code";

/** How far the details are. `"hidden"`: not asked for. `"failed"`: `onReveal` was rejected. */
export type PaymentCardReveal = "hidden" | "loading" | "shown" | "failed";

/** The props that say what is on the card and what can be done with it. */
export interface PaymentCardOwnProps {
  /** The name of the card, printed on it. */
  label: string;
  /** The end of the number, which everybody may see. */
  last4: string;
  /** As it is printed, `09/29`. */
  expiry: string;
  /** The person the card belongs to, as it is printed. */
  holder: string;
  /** Address of the picture on the card. Without it the card has the accent color. */
  art?: string;
  /** Under the card at rest: a limit, where it works. */
  note?: string;
  /**
   * Hands over the number and the code. Called each time the card turns to its back; the card waits for the promise and forgets the
   * details when it has turned back. Ask for a passkey or the like here. Without it the back shows no number.
   */
  onReveal?: () => PaymentCardDetails | Promise<PaymentCardDetails>;
  /** Whether the card is frozen: `true`, an accessor or a two-way Signal. */
  isFrozen?: Given<boolean>;
  /** Whether it is frozen at first, when the card keeps that by itself. */
  defaultFrozen?: boolean;
  /** Freezes or unfreezes. The button waits for the promise, and the frost comes only when it is done. */
  onFreezeChange?: (isFrozen: boolean) => unknown;
  /** The card lies on this side now. */
  onTurn?: (isBack: boolean) => void;
  /** The details were asked for, came, did not come, or are gone again. */
  onRevealChange?: (reveal: PaymentCardReveal) => void;
  /** How the digits of the number stand together: `[4, 6, 5]`. @default [4, 4, 4, 4] */
  groups?: readonly number[];
  /** How many digits the code has. @default 3 */
  codeLength?: number;
  /** Leaves out the ticks in the hand. */
  isSilent?: boolean;
  /** Your words in place of ours. */
  labels?: Partial<PaymentCardLabels>;
}
