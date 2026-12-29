/** `#` to `######`, then the words, then closing marks that do not count. */
export const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
/** Indent, fence and language of a line that opens a code block. */
export const FENCE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^\s`]*)[^`]*$/;
/** Three or more `-`, `*` or `_` alone on a line. */
export const RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
/** The mark that starts each line of a quote. */
export const QUOTE = /^ {0,3}> ?/;
/** Indent, mark, space and text of a list entry. */
export const ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*)|[ \t]*$)/;
/** A line of `=` or `-` that makes a heading of the text above it. */
export const UNDERLINE = /^ {0,3}(=+|-+)[ \t]*$/;

const BLANK = /^[ \t]*$/;
const FENCE_END = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const TABLE_DELIMITER = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const TAB = 4;

/** Cuts a text into lines, whatever system their ends come from. */
export const toLines = (source: string): string[] => source.replace(/\r\n?/g, "\n").split("\n");

/** Tells whether a line holds nothing but spaces and tabs. */
export const isBlank = (line: string): boolean => BLANK.test(line);

/** Finds the first line from `at` on that is not blank, or the end of the lines. */
export function skipBlank(lines: readonly string[], at: number): number {
  let next = at;
  while (next < lines.length && isBlank(lines[next]!)) next++;
  return next;
}

/** Tells whether a line closes the code block that `opener` has opened: the same mark, at least as long. */
export function isFenceEnd(line: string, opener: string): boolean {
  const mark = FENCE_END.exec(line)?.[1];
  return mark !== undefined && mark[0] === opener[0] && mark.length >= opener.length;
}

/** Tells whether a table starts at this line: a row with `|`, then the line that aligns the columns. */
export function isTableStart(lines: readonly string[], at: number): boolean {
  const below = lines[at + 1];
  return lines[at]!.includes("|") && below !== undefined && TABLE_DELIMITER.test(below);
}

/** Tells whether a line ends the paragraph above it without an empty line between them. */
export function interruptsText(line: string): boolean {
  if (HEADING.test(line) || FENCE.test(line) || RULE.test(line) || QUOTE.test(line)) return true;
  const item = ITEM.exec(line);
  // CommonMark: an entry without text never does, and a numbered one only when it is number 1.
  if (!item?.[4]) return false;
  const mark = item[2]!;
  return !/^\d/.test(mark) || /^1[.)]$/.test(mark);
}

/** Counts the columns a line is indented by, with a tab reaching to the next stop. */
export function indentOf(line: string): number {
  let columns = 0;
  for (const char of line) {
    if (char === " ") columns++;
    else if (char === "\t") columns += TAB - (columns % TAB);
    else break;
  }
  return columns;
}

/** Takes up to `count` columns of indent away from a line. */
export function dedent(line: string, count: number): string {
  let columns = 0;
  let at = 0;
  while (at < line.length && columns < count) {
    const char = line[at];
    if (char === " ") columns++;
    else if (char === "\t") columns += TAB - (columns % TAB);
    else break;
    at++;
  }
  return line.slice(at);
}

/** Takes all indent away from a line of text. */
export const trimIndent = (line: string): string => line.replace(/^[ \t]+/, "");
