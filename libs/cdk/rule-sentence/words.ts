/** A place for a value in the sentence. */
interface RuleSlotPart {
  /** The id of the slot. */
  slot: string;
  /** Words before it that are there only together with the value: "and " of a condition. */
  before?: string;
  /** Words after it that are there only together with the value. */
  after?: string;
}

/** Words, or a place for a value. */
export type RulePart = string | RuleSlotPart;

/** What a slot says now, `null` for nothing. */
export type RuleSlotValue = (slot: string) => string | null;

/** One piece the sentence is laid out with: a word, or a slot. */
export interface RulePiece {
  /** The same piece has the same key after a change. */
  key: string;
  /** A word, or what the slot says. `null`: an empty slot. */
  text: string | null;
  /** The id of the slot, when it is one. */
  slot?: string;
  /** No space before it: a comma after a slot, or a language without spaces. */
  isClose?: boolean;
}

/** The words of a text, each one piece. */
const wordsOf = (text: string, key: string, isAfterSlot: boolean): RulePiece[] => {
  const words = text.split(/[ \n\t]+/).filter(Boolean);
  return words.map((word, i) => ({
    key: `${key}.${i}`,
    text: word,
    ...(i === 0 && isAfterSlot && !/^\s/.test(text) ? { isClose: true } : {}),
  }));
};

/** Every word by itself, so a line can end between any two of them, and slots in one piece. */
export function rulePieces(parts: readonly RulePart[], value: RuleSlotValue): RulePiece[] {
  const pieces: RulePiece[] = [];
  /** What came last ends without a space. */
  let isOpen = false;
  /** Adds the words of a text. */
  const add = (text: string, key: string): void => {
    pieces.push(...wordsOf(text, key, isOpen));
    if (text.trim()) isOpen = !/\s$/.test(text);
    else if (text) isOpen = false;
  };
  /** Adds a slot, with the words that belong to its value. */
  const addSlot = ({ slot, before, after }: RuleSlotPart, i: number): void => {
    const text = value(slot);
    if (text !== null && before) add(before, `${i}<`);
    // Without its words the place for them keeps the space before it.
    else if (before && /^\s/.test(before)) isOpen = false;
    pieces.push({ key: slot, slot, text, ...(isOpen ? { isClose: true } : {}) });
    isOpen = true;
    if (text !== null && after) add(after, `${i}>`);
  };
  parts.forEach((part, i) => (typeof part === "string" ? add(part, String(i)) : addSlot(part, i)));
  return pieces;
}

/** The whole sentence, to be read out. */
export const ruleText = (parts: readonly RulePart[], value: RuleSlotValue): string =>
  parts
    .map((part) => {
      if (typeof part === "string") return part;
      const text = value(part.slot);
      return text === null ? "" : `${part.before ?? ""}${text}${part.after ?? ""}`;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
