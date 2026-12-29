import type { PaymentCardOwnProps } from "./card-props.ts";

const GROUPS: readonly number[] = [4, 4, 4, 4];
const CODE_LENGTH = 3;

/** How the number and the code look on the card. */
export interface PrintedNumbers {
  /** Writes a number in the groups of this card, `4000 0012 3456 2841`. */
  grouped: (number: string) => string;
  /** The number with dots in place of what nobody may see. */
  mask: () => string;
  /** Dots in place of the code. */
  hiddenCode: () => string;
}

/** Reads the groups and the lengths from the live props of the root. */
export function createPrintedNumbers(
  props: Pick<PaymentCardOwnProps, "codeLength" | "groups" | "last4">,
): PrintedNumbers {
  /** How many digits stand together, group by group. */
  const groups = (): readonly number[] => props.groups ?? GROUPS;
  const numbers: PrintedNumbers = {
    grouped: (number) => inGroups(number, groups()),
    mask() {
      const length = groups().reduce((sum, size) => sum + size, 0);
      const hidden = Math.max(0, length - props.last4.length);
      return inGroups("•".repeat(hidden) + props.last4, groups());
    },
    hiddenCode: () => "•".repeat(props.codeLength ?? CODE_LENGTH),
  };
  return numbers;
}

/** Puts spaces between the groups. What is longer than the groups goes on in the size of the last one. */
function inGroups(number: string, groups: readonly number[]): string {
  const digits = withoutSpaces(number);
  const parts: string[] = [];
  for (let at = 0, i = 0; at < digits.length; i++) {
    const size = Math.max(1, groups[Math.min(i, groups.length - 1)] ?? 4);
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join(" ");
}

/** Writes a number as one word, the way it is typed into a form. */
export const withoutSpaces = (number: string): string => number.replace(/\s/g, "");
