import { dedent, indentOf, interruptsText, isBlank, ITEM, skipBlank } from "./lines.ts";
import type { Cursor, ParseInside } from "./reader.ts";
import type { MarkdownBlock, MarkdownListItem } from "./types.ts";

const TASK = /^\[([ xX])\][ \t]+/;

/** The lines of one entry, without its mark and indent. */
interface ItemLines {
  /** The text after the mark, then the lines that belong to it. */
  body: string[];
  /** Whether there is an empty line inside, which makes the list loose. */
  hasGap: boolean;
  /** Whether an empty line follows, which makes the list loose when it goes on. */
  endsBlank: boolean;
}

/** Reads a list with all its entries. Another kind of mark starts another list. */
export function readList(cursor: Cursor, parseInside: ParseInside): MarkdownBlock | undefined {
  const { lines } = cursor;
  const first = ITEM.exec(lines[cursor.at]!);
  if (!first) return undefined;
  const mark = first[2]!;
  const ordered = /^\d/.test(mark);
  const items: MarkdownListItem[] = [];
  let tight = true;
  let isAfterBlank = false;
  while (cursor.at < lines.length) {
    const start = ITEM.exec(lines[cursor.at]!);
    if (!start || kindOf(start[2]!) !== kindOf(mark)) break;
    const { body, hasGap, endsBlank } = readItemLines(cursor, start);
    if (isAfterBlank || hasGap) tight = false;
    isAfterBlank = endsBlank;
    items.push(toItem(body, parseInside));
  }
  return { type: "list", ordered, start: ordered ? parseInt(mark, 10) : 1, tight, items };
}

/** The sign that all marks of one list share: the bullet, or what follows the number. */
const kindOf = (mark: string): string => mark.slice(-1);

/** Collects the lines of the entry that starts here and stops at the first one after it. */
function readItemLines(cursor: Cursor, start: RegExpExecArray): ItemLines {
  const { lines } = cursor;
  const width = textColumnOf(start);
  const body = [start[4] ?? ""];
  let hasGap = false;
  cursor.at++;
  while (cursor.at < lines.length) {
    const next = skipBlank(lines, cursor.at);
    const isAfterGap = next > cursor.at;
    if (isAfterGap && !isIndented(lines[next], width)) {
      cursor.at = next;
      return { body, hasGap, endsBlank: true };
    }
    for (; cursor.at < next; cursor.at++) body.push("");
    hasGap ||= isAfterGap;

    const text = textInItem(lines[next]!, width, body[body.length - 1]!);
    if (text === undefined) break;
    body.push(text);
    cursor.at++;
  }
  return { body, hasGap, endsBlank: false };
}

/** The column where the text of an entry starts. Lines indented that far belong to it. */
function textColumnOf([, indent, mark, space]: RegExpExecArray): number {
  const spaces = space ? indentOf(space) : 1;
  return indent!.length + mark!.length + (spaces > 4 ? 1 : spaces);
}

/** Tells whether there is a line that is indented by at least `width` columns. */
const isIndented = (line: string | undefined, width: number): boolean =>
  line !== undefined && indentOf(line) >= width;

/** Gives the text of a line that belongs to the entry, or nothing for one that ends it. */
function textInItem(line: string, width: number, above: string): string | undefined {
  if (isIndented(line, width)) return dedent(line, width);
  // Text can go on without an indent, but only text.
  const continuesText = !ITEM.test(line) && !interruptsText(line) && !isBlank(above);
  return continuesText ? line.trim() : undefined;
}

/** Makes an entry of its lines, and a task when it starts with a box. */
function toItem(body: string[], parseInside: ParseInside): MarkdownListItem {
  const task = TASK.exec(body[0]!);
  if (!task) return { checked: undefined, children: parseInside(body) };
  const [first, ...rest] = body;
  return { checked: task[1] !== " ", children: parseInside([first!.slice(task[0].length), ...rest]) };
}
