import { parseInline } from "./inline.ts";
import { interruptsText, isBlank, isTableStart } from "./lines.ts";
import type { Cursor } from "./reader.ts";
import type { MarkdownAlign, MarkdownBlock, MarkdownInline } from "./types.ts";

/** Reads a table: head, alignment, then a row per line. */
export function readTable(cursor: Cursor): MarkdownBlock | undefined {
  const { lines } = cursor;
  if (!isTableStart(lines, cursor.at)) return undefined;
  const head = cellsOf(lines[cursor.at]!);
  const align = cellsOf(lines[cursor.at + 1]!).map(alignOf);
  if (align.length !== head.length) return undefined;

  const rows: MarkdownInline[][][] = [];
  for (cursor.at += 2; cursor.at < lines.length && isRow(lines[cursor.at]!); cursor.at++) {
    const cells = cellsOf(lines[cursor.at]!);
    rows.push(head.map((_, column) => parseInline(cells[column] ?? "")));
  }
  return { type: "table", align, head: head.map((cell) => parseInline(cell)), rows };
}

/** Tells whether a line below the head is one more row. */
const isRow = (line: string): boolean => !isBlank(line) && line.includes("|") && !interruptsText(line);

/** Reads the alignment of a column from the colons around its dashes. */
function alignOf(dashes: string): MarkdownAlign {
  const isLeft = dashes.startsWith(":");
  const isRight = dashes.endsWith(":");
  if (isLeft && isRight) return "center";
  if (isRight) return "right";
  return isLeft ? "left" : null;
}

/** Cuts a row into the texts of its cells. A `|` in code or after a backslash does not count. */
function cellsOf(line: string): string[] {
  let row = line.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|") && !row.endsWith("\\|")) row = row.slice(0, -1);

  const cells: string[] = [];
  let cell = "";
  let isInCode = false;
  for (let i = 0; i < row.length; i++) {
    const char = row[i]!;
    if (char === "|" && !isInCode) {
      cells.push(cell.trim());
      cell = "";
      continue;
    }
    const isEscapedBar = char === "\\" && row[i + 1] === "|";
    if (isEscapedBar) i++;
    if (char === "`") isInCode = !isInCode;
    cell += isEscapedBar ? "|" : char;
  }
  cells.push(cell.trim());
  return cells;
}
