// `@rivetjs/cdk/money`: decimals of the currency, exact splits, what people type and paste.
import { expect, test } from "vitest";
import {
  amountText,
  cleanAmount,
  convertMinor,
  currencyDigits,
  currencySymbol,
  formatMoney,
  formatTyped,
  readAmount,
  splitMinor,
  toMinor,
  typeAmount,
} from "../money/index.tsx";

const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

test("decimals, symbol and its side come from the currency and the language", () => {
  expect(["JPY", "EUR", "KWD"].map(currencyDigits)).toEqual([0, 2, 3]);
  expect(currencySymbol({ currency: "PLN", locale: "pl" })).toBe("zł");
  expect(formatMoney(124050, { currency: "EUR" })).toBe("€1,240.50");
  expect(plain(formatMoney(124050, { currency: "EUR", locale: "de" }))).toBe("1.240,50 €");
  expect(formatMoney(5000, { currency: "JPY" })).toBe("¥5,000");
  expect(plain(formatMoney(1234, { currency: "KWD" }))).toMatch(/1\.234$/);
  expect(formatMoney(-320, { currency: "EUR" })).toBe("-€3.20");
  expect(formatMoney(320, { currency: "EUR", signDisplay: "always" })).toBe("+€3.20");
  expect(formatMoney(2500, { currency: "EUR", trimZeros: true })).toBe("€25");
  expect(formatMoney(2550, { currency: "EUR", trimZeros: true })).toBe("€25.50");
  expect(formatMoney(2550, { currency: "EUR", isPlain: true })).toBe("25.50");
});

test("binary fractions do not lose a cent", () => {
  expect(toMinor(1.005, "EUR")).toBe(101);
  expect(toMinor(0.1 + 0.2, "EUR")).toBe(30);
  expect(convertMinor(25000, 1.086, "EUR", "USD")).toBe(27150);
  expect(convertMinor(25000, 163.4, "EUR", "JPY")).toBe(40850);
});

test("a split adds up, whatever the weights", () => {
  expect(splitMinor(1000, [1, 1, 1])).toEqual([334, 333, 333]);
  expect(splitMinor(100, [1, 0, 1, 1])).toEqual([34, 0, 33, 33]);
  expect(splitMinor(-100, [1, 1, 1])).toEqual([-34, -33, -33]);
  expect(splitMinor(500, [0, 0])).toEqual([0, 0]);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    const total = Math.floor(next() * 1e6);
    const parts = splitMinor(
      total,
      Array.from({ length: 2 + (i % 7) }, () => next() ** 3),
    );
    expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
  }
});

test("typing: one key at a time, refused when it does not fit", () => {
  const type = (keys: string, digits = 2) =>
    [...keys].reduce((text, key) => typeAmount(text, key === "<" ? "back" : key, { digits, maxLength: 4 }) ?? text, "");
  expect(type("0012.5")).toBe("12.5");
  expect(type(".5")).toBe("0.5");
  expect(type("1.2.345")).toBe("1.23");
  expect(type("123456")).toBe("1234");
  expect(type("12.<<")).toBe("1");
  expect(type("12.5", 0)).toBe("125");
  expect(typeAmount("", "back", { digits: 2 })).toBeNull();
  expect(readAmount("12.", "EUR")).toBe(1200);
  expect(readAmount("12.5", "KWD")).toBe(12500);
  expect(amountText(1250, "EUR")).toBe("12.50");
  expect(amountText(1200, "EUR")).toBe("12");
  expect(amountText(1200, "JPY")).toBe("1200");
  expect(amountText(0, "EUR")).toBe("");
});

test("pasting: comma or dot, groups, symbols, other digits", () => {
  const clean = (text: string, locale = "en-US", digits = 2) => cleanAmount(text, { digits, locale });
  expect(clean("$1,234.50")).toBe("1234.50");
  expect(clean("1.234,50 €", "de")).toBe("1234.50");
  expect(clean("12,5")).toBe("12.5");
  expect(clean("1,234")).toBe("1234");
  expect(clean("1.234", "de")).toBe("1234");
  expect(clean("1.234.567", "en-US")).toBe("1234567");
  expect(clean("0.123")).toBe("0.12");
  expect(clean("12.")).toBe("12.");
  expect(clean("007")).toBe("7");
  expect(clean("١٢٫٥")).toBe("12.5");
  expect(clean("abc")).toBe("");
  expect(clean("12.9", "en-US", 0)).toBe("12");
});

test("an unfinished amount in the language", () => {
  const show = (text: string, locale?: string, currency = "EUR") => plain(formatTyped(text, { currency, ...(locale ? { locale } : {}) }));
  expect(["", "1234", "1234.", "12.5"].map((text) => show(text))).toEqual(["€0", "€1,234", "€1,234.", "€12.5"]);
  expect(show("1234.5", "de")).toBe("1.234,5 €");
  expect(show("0.", "uk", "UAH")).toBe("0, ₴");
});
