// `@rivetjs/cdk/money`: amounts as whole numbers of the smallest unit (cents), and the text people read and type for them.
// Pure functions, the same on the server and in the browser. What a currency looks like comes from `Intl`: how many decimals it
// has (yen 0, euro 2, Kuwaiti dinar 3), its short symbol, and on which side of the number the symbol stands.
import { cachedIntl } from "../i18n/intl-cache.ts";

export interface MoneyFormat {
  /** ISO 4217 code: `"EUR"`. */
  currency: string;
  /** @default "en-US" */
  locale?: string;
}

export interface FormatMoneyOptions extends MoneyFormat {
  /** `"always"` shows a plus too, `"never"` no sign at all. @default "auto" */
  signDisplay?: "auto" | "always" | "never" | "exceptZero" | "negative";
  /** `€25` for 2500, still `€25.50` for 2550. @default false */
  trimZeros?: boolean;
  /** Without the currency: `1,250.00`. @default false */
  isPlain?: boolean;
}

/** `"1234.5"`: digits and at most one dot, whatever the language. The empty text is no amount yet. */
export type AmountText = string;

const moneyFormat = ({ currency, locale = "en-US" }: MoneyFormat, more: Intl.NumberFormatOptions = {}): Intl.NumberFormat =>
  cachedIntl(Intl.NumberFormat, locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", ...more } as Intl.NumberFormatOptions);

/** Decimals of a currency: 2 for euro, 0 for yen, 3 for Kuwaiti dinar. */
export const currencyDigits = (currency: string): number => moneyFormat({ currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** The short symbol: `€`, `$`, `zł`. */
export const currencySymbol = (format: MoneyFormat): string =>
  moneyFormat(format)
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? format.currency;

/** The sign between the whole number and its decimals: `.` or `,`. */
export const decimalSign = (locale = "en-US"): string =>
  cachedIntl(Intl.NumberFormat, locale, {})
    .formatToParts(0.5)
    .find((part) => part.type === "decimal")?.value ?? ".";

/** `12.5` euro → `1250`. */
export const toMinor = (amount: number, currency: string): number => Math.round(Number(`${amount}e${currencyDigits(currency)}`)) || 0;

/** `1250` cents → `12.5`. */
export const fromMinor = (minor: number, currency: string): number => Number(`${minor}e-${currencyDigits(currency)}`);

/** `124050` → `€1,240.50`. */
export function formatMoney(minor: number, { signDisplay, trimZeros, isPlain, ...format }: FormatMoneyOptions): string {
  const digits = currencyDigits(format.currency);
  const shown = trimZeros && minor % 10 ** digits === 0 ? 0 : digits;
  const more: Intl.NumberFormatOptions = { minimumFractionDigits: shown, maximumFractionDigits: shown };
  if (signDisplay) more.signDisplay = signDisplay;
  if (isPlain) more.style = "decimal";
  return moneyFormat(format, more).format(fromMinor(minor, format.currency));
}

/**
 * Shares a sum by weights so that the parts add up to it exactly. What rounding leaves over goes, one unit each, to those who
 * lost the most by it.
 */
export function splitMinor(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((all, weight) => all + Math.max(0, weight), 0);
  if (!(sum > 0)) return weights.map(() => 0);
  const sign = total < 0 ? -1 : 1;
  const size = Math.abs(Math.round(total));
  const exact = weights.map((weight) => (Math.max(0, weight) / sum) * size);
  // A hair below a whole number is that number: 0.1 + 0.2.
  const parts = exact.map((value) => Math.floor(value + 1e-7));
  let left = size - parts.reduce((all, part) => all + part, 0);
  const order = exact.map((value, i) => [value - parts[i]!, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) if (left > 0 && weights[i]! > 0) (parts[i]!++, left--);
  return parts.map((part) => part * sign || 0);
}

/** An amount in another currency. `rate`: how much of `to` one `from` is. */
export const convertMinor = (minor: number, rate: number, from: string, to: string): number => toMinor(fromMinor(minor, from) * rate, to);

/** The amount a typed text stands for, in the smallest unit. */
export function readAmount(text: AmountText, currency: string): number {
  const digits = currencyDigits(currency);
  const [whole = "", fraction = ""] = text.split(".");
  return Number(whole + fraction.slice(0, digits).padEnd(digits, "0")) || 0;
}

/** The text somebody would have typed for an amount: `1250` → `12.50`, `0` → nothing. */
export function amountText(minor: number, currency: string): AmountText {
  if (!minor) return "";
  const digits = currencyDigits(currency);
  return fromMinor(minor, currency)
    .toFixed(digits)
    .replace(digits ? /\.0+$/ : /$^/, "");
}

export interface TypingLimits {
  /** Decimals somebody can type, `currencyDigits(currency)`. */
  digits: number;
  /** Digits before the decimal sign. @default 7 */
  maxLength?: number;
}

/** One more key: `"0"` to `"9"`, `"."` or `"back"`. `null` when it does not fit: a second dot, a third cent, nothing to delete. */
export function typeAmount(text: AmountText, key: string, { digits, maxLength = 7 }: TypingLimits): AmountText | null {
  const [whole = "", fraction] = text.split(".");
  if (key === "back") return text ? text.slice(0, -1) : null;
  if (key === ".") return fraction !== undefined || digits === 0 ? null : `${text || "0"}.`;
  if (!/^\d$/.test(key)) return null;
  if (fraction !== undefined) return fraction.length < digits ? text + key : null;
  if (whole === "0") return key === "0" ? null : key;
  return whole.length < maxLength ? text + key : null;
}

/** What `Intl` uses for the digits of a language, `٣` for `3`. */
const LOCAL_DIGITS = /[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef]/g;

/**
 * Makes an amount of anything typed or pasted: `1.234,50 €`, `$1,234.5`, `12,5`. With both signs the last one is the decimal sign.
 * One sign alone is a group sign only when three digits follow, it is not the decimal sign of `locale`, and more digits than a
 * leading zero stand before it.
 */
export function cleanAmount(input: string, { digits, maxLength = 7, locale }: TypingLimits & { locale?: string }): AmountText {
  const text = input
    .replace(LOCAL_DIGITS, (char) => String((char.charCodeAt(0) & 15) - (char > "\u0900" ? 6 : 0)))
    .replace(/٫/g, ".")
    .replace(/[^\d.,]/g, "");
  const at = Math.max(text.lastIndexOf("."), text.lastIndexOf(","));
  let point = at;
  if (at >= 0) {
    const sign = text[at]!;
    const isAlone = text.indexOf(sign) === at;
    const hasOther = text.includes(sign === "." ? "," : ".");
    const after = text.length - at - 1;
    if (!isAlone) point = -1;
    else if (!hasOther && after === 3 && digits !== 3 && sign !== decimalSign(locale) && !/^0?[.,]/.test(text)) point = -1;
  }
  const whole = (point < 0 ? text : text.slice(0, point))
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, maxLength);
  if (point < 0 || digits === 0) return whole;
  return `${whole || "0"}.${text
    .slice(point + 1)
    .replace(/\D/g, "")
    .slice(0, digits)}`;
}

/**
 * A typed amount as people write it in their language, unfinished as it is: `"1234."` → `€1,234.`, `"12.5"` → `€12.5`,
 * nothing → `€0`.
 */
export function formatTyped(text: AmountText, format: MoneyFormat): string {
  const [whole = "", fraction] = text.split(".");
  const locale = format.locale ?? "en-US";
  const digit = cachedIntl(Intl.NumberFormat, locale, { useGrouping: false });
  let isDone = false;
  return moneyFormat(format, { minimumFractionDigits: 0, maximumFractionDigits: 0 })
    .formatToParts(Number(whole) || 0)
    .map((part, i, parts) => {
      const isNumber = part.type === "integer" || part.type === "group";
      const isLast = isNumber && !parts.slice(i + 1).some((next) => next.type === "integer");
      if (!isLast || isDone || fraction === undefined) return part.value;
      isDone = true;
      return part.value + decimalSign(locale) + [...fraction].map((char) => digit.format(Number(char))).join("");
    })
    .join("");
}
