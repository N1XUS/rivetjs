import type { TerminalStyle, TerminalTone } from "./types.ts";

/** The eight colours of a terminal in their order: black, red, green, yellow, blue, magenta, cyan, white. */
const TONES: readonly (TerminalTone | undefined)[] = [
  undefined,
  "danger",
  "success",
  "warning",
  "accent",
  "accent",
  "accent",
  undefined,
];

const RESET = 0;
const BOLD = 1;
const NOT_BOLD = 22;
const COLOR = 30;
const MIXED_COLOR = 38;
const NO_COLOR = 39;
const MIXED_BACKGROUND = 48;
const BRIGHT_COLOR = 90;

/** A style while the numbers of a code change it. */
type Draft = { -readonly [Key in keyof TerminalStyle]: TerminalStyle[Key] };

/** Applies the numbers of a colour code, such as `1;31`, to the style before it. */
export function applyStyleCode(style: TerminalStyle, code: string): TerminalStyle {
  const numbers = code === "" ? [RESET] : code.split(/[;:]/).map(Number);
  const next: Draft = { ...style };
  for (let at = 0; at < numbers.length; at++) {
    const number = numbers[at]!;
    const isMixed = number === MIXED_COLOR || number === MIXED_BACKGROUND;
    if (!isMixed) applyNumber(next, number);
    if (number === MIXED_COLOR) next.tone = mixedTone(numbers, at);
    if (isMixed) at += isOneOf256(numbers, at) ? 2 : 4;
  }
  return { ...(next.tone && { tone: next.tone }), ...(next.isStrong && { isStrong: true }) };
}

/** A mixed colour is one of 256 (`38;5;n`) or three numbers (`38;2;r;g;b`). `at` is the place of its first number. */
const isOneOf256 = (numbers: readonly number[], at: number): boolean => numbers[at + 1] === 5;

/** Finds the tone of a mixed colour: the first 16 of 256 are the ones we know, the others mean nothing. */
function mixedTone(numbers: readonly number[], at: number): TerminalTone | undefined {
  const index = numbers[at + 2] ?? 16;
  return isOneOf256(numbers, at) && index < 16 ? TONES[index % 8] : undefined;
}

/** Applies one number that stands for itself: bold, a colour, or the end of either. */
function applyNumber(style: Draft, number: number): void {
  if (number === BOLD) style.isStrong = true;
  if (number === RESET || number === NOT_BOLD) style.isStrong = undefined;
  if (number === RESET || number === NO_COLOR) style.tone = undefined;
  const color = number - (number >= BRIGHT_COLOR ? BRIGHT_COLOR : COLOR);
  if (color >= 0 && color < TONES.length) style.tone = TONES[color];
}

/** Tells whether text of this style looks like ordinary output. */
export const isPlain = ({ tone, isStrong }: TerminalStyle): boolean => !tone && !isStrong;

/** Tells whether two pieces of text look the same and can be one. */
export const isSameStyle = (one: TerminalStyle, other: TerminalStyle): boolean =>
  one.tone === other.tone && !one.isStrong === !other.isStrong;
