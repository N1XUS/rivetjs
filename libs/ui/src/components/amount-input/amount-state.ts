import { amountText, formatMoney, formatTyped, readAmount } from "@rivetjs/cdk/money";
import type { AmountText, MoneyFormat } from "@rivetjs/cdk/money";
import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

/** The props that hold the amount and say how much there is. */
export interface AmountProps {
  /** The amount in the smallest unit (`1250` for €12.50), an accessor or a two-way Signal. */
  value?: Given<number>;
  /** The amount to start with when the component holds it. @default 0 */
  defaultValue?: number;
  /** ISO 4217 code of the currency. It decides how many decimals there are. @default "USD" */
  currency?: string;
  /** Language the number is written in. @default the nearest I18nProvider */
  locale?: string;
  /** What there is to send, in the smallest unit. It stands under the amount, a press takes all of it, and more cannot be sent. */
  balance?: number;
}

/** The amount, the balance and the texts made of them, for the root and its parts. */
export interface AmountState {
  /** Currency and language of all amounts here. */
  money: () => Required<MoneyFormat>;
  /** The amount in the smallest unit, held by the app or here. */
  value: () => number;
  /** What was typed for the amount, such as `"12."`. */
  typed: () => AmountText;
  /** The amount as it stands on the page, unfinished as it may be. */
  text: () => string;
  /** The amount in as few digits as it needs, for the button and the result. */
  shortText: () => string;
  /** What is left, also before the app has booked what was sent. */
  balance: () => number | undefined;
  /** What is left as text, `undefined` when the app gave no balance. */
  balanceText: () => string | undefined;
  /** Whether nothing or only zeros are typed. */
  isEmpty: () => boolean;
  /** Whether the amount is more than there is. */
  isOver: () => boolean;
  /** How much is missing as text, empty when there is enough. */
  missingText: () => string;
  /** The amount on the button: empty as long as there is nothing to send. */
  sendable: () => string;
  /** Stores what was typed, here and in the Signal of the app. */
  set: (amount: number, typed: AmountText) => void;
  /** Remembers the balance of this moment, to see later whether the app has booked. */
  startSending: () => void;
  /** Takes the sent amount off the balance until the app does it. */
  bookSent: () => void;
}

/** An amount that was sent from here while the app still shows the old balance. */
interface Unbooked {
  /** The balance of the app when the amount was sent. */
  balance: number;
  /** What to take off as long as that balance stands. */
  amount: number;
}

/** Creates the amount, held by the app when it passes one and by the component otherwise. */
export function createAmountState(props: AmountProps, nearestLocale: string): AmountState {
  const ownValue = signal(untrack(() => props.defaultValue ?? 0));
  /** What was typed last: `"12."` is the same amount as `"12"`. */
  const lastTyped = signal<AmountText>("");
  /** What was sent from here and not booked by the app yet. */
  const unbooked = signal<Unbooked | null>(null);
  let balanceBefore: number | undefined;

  const state: AmountState = {
    money: () => ({ currency: props.currency ?? "USD", locale: props.locale ?? nearestLocale }),
    value: () => readGiven(props.value) ?? ownValue(),
    typed() {
      const { currency } = state.money();
      const isLast = readAmount(lastTyped(), currency) === state.value();
      return isLast ? lastTyped() : amountText(state.value(), currency);
    },
    text: () => formatTyped(state.typed(), state.money()),
    shortText: () =>
      formatMoney(state.value(), { ...state.money(), trimZeros: !state.typed().includes(".") }),
    balance() {
      const sent = unbooked();
      return sent && sent.balance === props.balance ? sent.balance - sent.amount : props.balance;
    },
    balanceText() {
      const balance = state.balance();
      return balance === undefined ? undefined : formatMoney(balance, state.money());
    },
    isOver() {
      const balance = state.balance();
      return balance !== undefined && state.value() > balance;
    },
    isEmpty: () => !state.value(),
    missingText: () => (state.isOver() ? formatMoney(state.value() - state.balance()!, state.money()) : ""),
    sendable: () => (state.isEmpty() || state.isOver() ? "" : state.shortText()),
    set(amount, typed) {
      lastTyped.set(typed);
      storeGiven(
        untrack(() => props.value),
        ownValue,
        amount,
      );
    },
    startSending() {
      balanceBefore = props.balance;
    },
    bookSent() {
      const { balance } = props;
      if (balance === undefined || balance !== balanceBefore) return;
      unbooked.set({ balance, amount: balance - state.balance()! + state.value() });
    },
  };
  return state;
}
