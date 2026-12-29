import { parseInline } from "./inline.ts";
import {
  dedent,
  FENCE,
  HEADING,
  interruptsText,
  isBlank,
  isFenceEnd,
  isTableStart,
  QUOTE,
  RULE,
  toLines,
  trimIndent,
  UNDERLINE,
} from "./lines.ts";
import { readList } from "./list.ts";
import { MAX_NESTING } from "./reader.ts";
import type { Cursor, ParseInside } from "./reader.ts";
import { readTable } from "./table.ts";
import type { MarkdownBlock } from "./types.ts";

/** Reads a whole Markdown document into blocks of plain data. */
export function parseMarkdown(source: string): MarkdownBlock[] {
  return parseLines(toLines(source), 0);
}

/** Reads lines into blocks. The order of the readers matters: `- - -` is a rule, not a list. */
function parseLines(lines: readonly string[], depth: number): MarkdownBlock[] {
  if (depth >= MAX_NESTING) return asOneParagraph(lines);
  const blocks: MarkdownBlock[] = [];
  const cursor: Cursor = { lines, at: 0 };
  /** Reads what is inside a block, one level deeper. */
  const parseInside: ParseInside = (inside) => parseLines(inside, depth + 1);
  while (cursor.at < lines.length) {
    if (isBlank(lines[cursor.at]!)) {
      cursor.at++;
      continue;
    }
    blocks.push(
      readFence(cursor) ??
        readHeading(cursor) ??
        readRule(cursor) ??
        readQuote(cursor, parseInside) ??
        readList(cursor, parseInside) ??
        readTable(cursor) ??
        readParagraph(cursor),
    );
  }
  return blocks;
}

/** Turns blocks that are nested too deep into text. */
function asOneParagraph(lines: readonly string[]): MarkdownBlock[] {
  const text = lines.map(trimIndent).join("\n").trim();
  return text ? [{ type: "paragraph", children: parseInline(text) }] : [];
}

/** Reads a code block, up to its closing fence or the end of the source. */
function readFence(cursor: Cursor): MarkdownBlock | undefined {
  const { lines } = cursor;
  const fence = FENCE.exec(lines[cursor.at]!);
  if (!fence) return undefined;
  const indent = fence[1]!.length;
  const opener = fence[2]!;
  const code: string[] = [];
  let closed = false;
  cursor.at++;
  while (!closed && cursor.at < lines.length) {
    const line = lines[cursor.at++]!;
    closed = isFenceEnd(line, opener);
    if (!closed) code.push(dedent(line, indent));
  }
  // While an answer arrives, its last line is empty until the next word comes.
  if (!closed && code[code.length - 1] === "") code.pop();
  return { type: "code", lang: fence[3]!.toLowerCase(), value: code.join("\n"), closed };
}

/** Reads a heading that starts with `#`. */
function readHeading(cursor: Cursor): MarkdownBlock | undefined {
  const heading = HEADING.exec(cursor.lines[cursor.at]!);
  if (!heading) return undefined;
  cursor.at++;
  return {
    type: "heading",
    level: heading[1]!.length as 1 | 2 | 3 | 4 | 5 | 6,
    children: parseInline(heading[2] ?? ""),
  };
}

/** Reads a line that divides two parts of the document. */
function readRule(cursor: Cursor): MarkdownBlock | undefined {
  if (!RULE.test(cursor.lines[cursor.at]!)) return undefined;
  cursor.at++;
  return { type: "hr" };
}

/** Reads a quote. Lines without the mark belong to it as long as they continue its text. */
function readQuote(cursor: Cursor, parseInside: ParseInside): MarkdownBlock | undefined {
  const { lines } = cursor;
  if (!QUOTE.test(lines[cursor.at]!)) return undefined;
  const quoted: string[] = [];
  for (; cursor.at < lines.length; cursor.at++) {
    const line = lines[cursor.at]!;
    const isQuoted = QUOTE.test(line);
    if (!isQuoted && (isBlank(line) || interruptsText(line))) break;
    quoted.push(isQuoted ? line.replace(QUOTE, "") : line);
  }
  return { type: "blockquote", children: parseInside(quoted) };
}

/** Reads a paragraph, which becomes a heading when a line of `=` or `-` stands below it. */
function readParagraph(cursor: Cursor): MarkdownBlock {
  const { lines } = cursor;
  const text = [trimIndent(lines[cursor.at]!)];
  let level: 1 | 2 | undefined;
  for (cursor.at++; cursor.at < lines.length; cursor.at++) {
    const line = lines[cursor.at]!;
    if (isBlank(line)) break;
    const underline = UNDERLINE.exec(line)?.[1];
    if (underline) {
      level = underline[0] === "=" ? 1 : 2;
      cursor.at++;
      break;
    }
    if (interruptsText(line) || isTableStart(lines, cursor.at)) break;
    text.push(trimIndent(line));
  }
  // Spaces before a line end stay: `parseInline` makes hard breaks of them.
  const children = parseInline(text.join("\n").trimEnd());
  return level ? { type: "heading", level, children } : { type: "paragraph", children };
}
