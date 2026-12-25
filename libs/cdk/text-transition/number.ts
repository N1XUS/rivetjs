// One rule for every number that moves: it grows, its digits go up; it gets smaller, they go down. For numbers a text holds; `rollNumber`
// is told the value behind them.

/** A number with its sign and its separators. The minus of a range ("2-5") is none. */
const NUMBER = /(?<!\p{Nd})[-\u2212]?\p{Nd}+(?:[.,\u066b\u066c\u00a0\u202f'\u2019]\p{Nd}+)*/gu;

/** `1,284.50`, `1.284,50`, `١٢`. One separator with three digits after it groups, any other last one is the decimal sign. */
function valueOf(text: string): number {
  const groups = text.split(/\P{Nd}+/u).filter(Boolean);
  const signs = new Set(text.match(/\p{Nd}\P{Nd}(?=\p{Nd})/gu)?.map((part) => part.at(-1)));
  const last = groups.at(-1)!;
  const hasDecimals = groups.length > 1 && (signs.size > 1 || (groups.length === 2 && last.length !== 3));
  // Decimal digits of a script stand in a row of ten from its zero on.
  const latin = (part: string): string =>
    part.replace(/\p{Nd}/gu, (digit) => {
      let zero = digit.codePointAt(0)!;
      const code = zero;
      while (code - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
      return String(code - zero);
    });
  const value = +(hasDecimals ? `${groups.slice(0, -1).map(latin).join("")}.${latin(last)}` : groups.map(latin).join(""));
  return /^[-\u2212]/.test(text) ? -value : value;
}

/** Both texts say the same but for their numbers, and the first number that differs got smaller: "3 / 8" to "2 / 8", "10:30" to "9:59". */
export function isFalling(from: string, to: string): boolean {
  if (from.replace(NUMBER, "0") !== to.replace(NUMBER, "0")) return false;
  const [old, next] = [from.match(NUMBER) ?? [], to.match(NUMBER) ?? []];
  const i = old.findIndex((text, at) => valueOf(text) !== valueOf(next[at]!));
  return i >= 0 && valueOf(next[i]!) < valueOf(old[i]!);
}
