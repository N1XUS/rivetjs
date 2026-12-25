// The sentence as data, in the order of its language, and the pieces it is laid out with.

/** Words, or a place for a value. `before` and `after` are words that are there only together with the value: "and " of a condition. */
export type RulePart = string | { slot: string; before?: string; after?: string };

/** What a slot says now, `null` for nothing. */
export type RuleSlotValue = (slot: string) => string | null;

export interface RulePiece {
  /** The same piece has the same key after a change. */
  key: string;
  /** A word, or what the slot says. `null`: an empty slot. */
  text: string | null;
  slot?: string;
  /** No space before it: a comma after a slot, or a language without spaces. */
  isClose?: boolean;
}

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
  const add = (text: string, key: string): void => {
    pieces.push(...wordsOf(text, key, isOpen));
    if (text.trim()) isOpen = !/\s$/.test(text);
    else if (text) isOpen = false;
  };
  parts.forEach((part, i) => {
    if (typeof part === "string") return add(part, String(i));
    const text = value(part.slot);
    if (text !== null && part.before) add(part.before, `${i}<`);
    // Without its words the place for them keeps the space before it.
    else if (part.before && /^\s/.test(part.before)) isOpen = false;
    pieces.push({ key: part.slot, slot: part.slot, text, ...(isOpen ? { isClose: true } : {}) });
    isOpen = true;
    if (text !== null && part.after) add(part.after, `${i}>`);
  });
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
