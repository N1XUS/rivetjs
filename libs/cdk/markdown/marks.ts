import type { MarkdownInline } from "./types.ts";

const WORD = /[\p{L}\p{N}]/u;

/**
 * Remembers what earlier scans of one text have found out, so that marks nobody closes cost one pass in all and not one pass each
 * (`"[".repeat(n)`). Each part is made at its first use, because most texts need none.
 */
export interface ScanMemory {
  /** For each `[` a scan has passed: the place of its `]`, or -1 without one. */
  brackets?: Map<number, number>;
  /** For each mark: `PASSED` or `STARTED` at the places where a scan has found no end. */
  dead?: Map<string, Uint8Array>;
}

/** A scan without success went over this place, so any later one that comes here can stop. */
const PASSED = 1;
/** A scan without success started here and has not looked at the place itself. */
const STARTED = 2;

/** Tells whether a character is a letter or a digit of any language. */
export const isWord = (char: string | undefined): boolean => char !== undefined && WORD.test(char);

/** Finds the end of a run of the same character, such as the ticks before a code span. */
export function endOfRun(src: string, at: number): number {
  let end = at + 1;
  while (src[end] === src[at]) end++;
  return end;
}

/** Goes to the last tick of the code span that starts here, or stays when nothing closes it. */
function skipCode(src: string, at: number): number {
  const open = endOfRun(src, at);
  const ticks = src.slice(at, open);
  const close = src.indexOf(ticks, open);
  return close > 0 ? close + ticks.length - 1 : at;
}

/** Finds the `]` that belongs to the `[` at `open`, or -1. Brackets inside, code and escapes are skipped. */
export function closingBracket(src: string, open: number, memory: ScanMemory): number {
  const brackets = (memory.brackets ??= new Map());
  return brackets.get(open) ?? scanBrackets(src, open, brackets);
}

/** Goes from the `[` at `open` to its `]` and remembers every pair on the way. */
function scanBrackets(src: string, open: number, brackets: Map<number, number>): number {
  const pending: number[] = [];
  for (let i = open; i < src.length; i++) {
    const char = src[i];
    if (char === "\\") i++;
    else if (char === "`") i = skipCode(src, i);
    else if (char === "[") {
      const close = brackets.get(i);
      if (close === undefined) pending.push(i);
      else if (close < 0) break;
      else i = close;
    } else if (char === "]") {
      const start = pending.pop()!;
      brackets.set(start, i);
      if (start === open) return i;
    }
  }
  for (const start of pending) brackets.set(start, -1);
  return -1;
}

/** Finds the mark that closes the one ending at `from`, or -1. Code and escapes are skipped. */
export function closingMark(src: string, from: number, mark: string, memory: ScanMemory): number {
  const known = memory.dead?.get(mark);
  if (known?.[from]) return -1;
  for (let i = from; i < src.length; i++) {
    if (known?.[i] === PASSED && i > from) break;
    const char = src[i];
    if (char === "\\") i++;
    else if (char === "`") i = skipCode(src, i);
    else if (i > from && src.startsWith(mark, i) && canClose(src, i, mark)) return i;
  }
  rememberDead(src, from, mark, (memory.dead ??= new Map()));
  return -1;
}

/** Tells whether a mark may close here: right after a word, and not as a part of a longer run. */
function canClose(src: string, at: number, mark: string): boolean {
  const before = src[at - 1]!;
  const after = src[at + mark.length];
  if (/\s/.test(before)) return false;
  if (mark.length === 1 && (after === mark || before === mark)) return false;
  return mark[0] !== "_" || !isWord(after);
}

/** Goes over the places of a scan without success once more and marks them. */
function rememberDead(src: string, from: number, mark: string, dead: Map<string, Uint8Array>): void {
  const places = dead.get(mark) ?? new Uint8Array(src.length + 1);
  dead.set(mark, places);
  for (let i = from; i < src.length; i++) {
    if (places[i] === PASSED && i > from) break;
    places[i] = i === from ? STARTED : PASSED;
    if (src[i] === "\\") i++;
    else if (src[i] === "`") i = skipCode(src, i);
  }
}

/** Makes the node that a pair of marks stands for. Three marks are both bold and italic. */
export function markedNode(mark: string, children: MarkdownInline[]): MarkdownInline {
  if (mark === "~~") return { type: "del", children };
  if (mark.length === 3) return { type: "strong", children: [{ type: "em", children }] };
  return { type: mark.length === 2 ? "strong" : "em", children };
}
