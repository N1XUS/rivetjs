import { cleanAmount, currencyDigits, readAmount } from "../money/index.tsx";
import type { CurrencySwapOptions } from "./types.ts";

/** Longer than anything somebody types, so that an amount of the server is never cut. */
const LONGEST_AMOUNT = 15;

/** One of the two sides. It keeps its currency while it travels. */
export interface Side {
  /** The box of the side, which moves as a whole. */
  element: HTMLElement;
  /** The real text field over the amount. */
  field: HTMLInputElement | null;
  /** The amount as people read it, one text node. */
  text: HTMLElement | null;
  /** The coin with the symbol of the currency, or a picture of the app. */
  coin: HTMLElement | null;
  /** The letters of the currency, one text node. */
  code: HTMLElement | null;
  /** ISO 4217 code of the currency on this side. */
  currency: string;
  /** The amount in the smallest unit of its currency. */
  amount: number;
}

/** Both sides, in the order of the page and in the order people see. */
export interface SidePair {
  /** The sides in the order they had at the start, which never changes. */
  readonly all: readonly [Side, Side];
  /** The side that stands first in the page. */
  first: Side;
  /** The side that stands second in the page. */
  second: Side;
  /** Whether people see the second one on top, or on its way there. */
  isTurned: boolean;
  /** The side that is paid, on top. */
  readonly paying: Side;
  /** The side that is received, below the other. */
  readonly receiving: Side;
}

/** Reads the two sides from the page, with their currencies and amounts. */
export function readSides(row: HTMLElement | null, options: CurrencySwapOptions): SidePair {
  const { value } = options;
  const [first, second] = row?.querySelectorAll<HTMLElement>("[data-currency-side]") ?? [];
  const all = [
    readSide(first, value?.from ?? "", options.locale),
    readSide(second, value?.to ?? "", options.locale),
  ] as const;
  const pair: SidePair = {
    all,
    first: all[0],
    second: all[1],
    isTurned: false,
    get paying() {
      return pair.isTurned ? pair.second : pair.first;
    },
    get receiving() {
      return pair.isTurned ? pair.first : pair.second;
    },
  };
  return pair;
}

/** Reads one side. An app may show the rate alone, so a side that is nowhere still counts. */
function readSide(found: HTMLElement | undefined, given: string, locale: string | undefined): Side {
  const element = found ?? document.createElement("div");
  /** Finds a piece of the side by the name in its attribute. */
  const find = <T extends HTMLElement = HTMLElement>(name: string): T | null =>
    element.querySelector<T>(`[data-currency-${name}]`);
  const currency = element.dataset.currencySide ?? given;
  const field = find<HTMLInputElement>("field");
  const limits = { digits: currencyDigits(currency), maxLength: LONGEST_AMOUNT, locale };
  return {
    element,
    field,
    text: find("text"),
    coin: find("coin"),
    code: find("code"),
    currency,
    amount: field ? readAmount(cleanAmount(field.value, limits), currency) : 0,
  };
}

/** Asks the app how much of the received currency one of the paid currency is. */
export const currentRate = ({ paying, receiving }: SidePair, options: CurrencySwapOptions): number =>
  options.rate(paying.currency, receiving.currency) || 0;
