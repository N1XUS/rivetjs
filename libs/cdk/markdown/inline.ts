import { readTarget, safeUrl } from "./link.ts";
import type { LinkTarget } from "./link.ts";
import { closingBracket, closingMark, endOfRun, isWord, markedNode } from "./marks.ts";
import type { ScanMemory } from "./marks.ts";
import { MAX_NESTING } from "./reader.ts";
import type { MarkdownInline } from "./types.ts";

/** Every character that can start something. All others are text and are taken in one piece. */
const MARK = /[\n\\`![<*_~]|http/g;
const ESCAPABLE = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;
const BARE_URL = /^https?:\/\/[^\s<]*[^\s<.,:;"')\]!?*_~]/;
const ANGLE_URL = /^<([a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^\s<>]*)>/;

/** A text while it is read. A reader takes what starts at `at` and moves on, or returns `false`. */
interface InlineReader {
  /** The text with its Markdown marks. */
  readonly src: string;
  /** How many links and marks this text stands in. */
  readonly depth: number;
  /** What was read so far, without the text that is still collected. */
  readonly nodes: MarkdownInline[];
  /** What scans of this text have found out, for the next ones. */
  readonly memory: ScanMemory;
  /** The place of the character to read next. */
  at: number;
  /** Finished lines of the text that is collected. */
  lines: string;
  /** Its last line, held alone: a line end looks at the spaces before it, not at the whole text. */
  line: string;
}

/** Reads the marks inside a line or paragraph: bold, code, links and the like. */
export function parseInline(src: string): MarkdownInline[] {
  return readAll(src, 0);
}

/** Gives the plain words of nodes, for the `alt` of an image, a name or a copy. */
export function textOf(nodes: readonly MarkdownInline[]): string {
  return nodes.map(plainText).join("");
}

/** Gives the plain words of one node and of all nodes in it. */
function plainText(node: MarkdownInline): string {
  if (node.type === "text" || node.type === "code") return node.value;
  if (node.type === "image") return node.alt;
  return node.type === "br" ? "\n" : textOf(node.children);
}

/** Reads a text from start to end. Text without marks, or nested too deep, stays as it is. */
function readAll(src: string, depth: number): MarkdownInline[] {
  if (depth >= MAX_NESTING || nextMark(src, 0) === src.length)
    return src ? [{ type: "text", value: src }] : [];
  const reader: InlineReader = { src, depth, nodes: [], memory: {}, at: 0, lines: "", line: "" };
  while (reader.at < src.length) {
    if (!readMark(reader)) addText(reader, nextMark(src, reader.at + 1));
  }
  endText(reader);
  return reader.nodes;
}

/** Reads what the character here can start. `false` when it is only text. */
function readMark(reader: InlineReader): boolean {
  switch (reader.src[reader.at]) {
    case "\n":
      return readLineEnd(reader);
    case "\\":
      return readEscape(reader);
    case "`":
      return readCode(reader);
    case "!":
      return readImage(reader);
    case "[":
      return readLink(reader);
    case "<":
      return readAngleUrl(reader);
    case "h":
      return readBareUrl(reader);
    case "*":
    case "_":
    case "~":
      return readMarked(reader);
    default:
      return false;
  }
}

/** Finds the next character that can start something, or the end of the text. */
function nextMark(src: string, from: number): number {
  MARK.lastIndex = from;
  return MARK.exec(src)?.index ?? src.length;
}

/** Collects the text up to `end` and goes on there. */
function addText(reader: InlineReader, end: number): boolean {
  reader.line += reader.src.slice(reader.at, end);
  reader.at = end;
  return true;
}

/** Makes a node of the text collected so far. */
function endText(reader: InlineReader): void {
  const value = reader.lines + reader.line;
  if (value) reader.nodes.push({ type: "text", value });
  reader.lines = "";
  reader.line = "";
}

/** Adds a node after the text before it and goes on at `end`. */
function addNode(reader: InlineReader, node: MarkdownInline, end: number): boolean {
  endText(reader);
  reader.nodes.push(node);
  reader.at = end;
  return true;
}

/** Ends a line: with a hard break after two spaces or a backslash, otherwise the text goes on. */
function readLineEnd(reader: InlineReader): boolean {
  const { line } = reader;
  const isSpaced = line.endsWith("  ");
  if (isSpaced || line.endsWith("\\")) {
    reader.line = isSpaced ? trimSpaces(line) : line.slice(0, -1);
    return addNode(reader, { type: "br" }, reader.at + 1);
  }
  reader.lines += trimSpaces(line) + "\n";
  reader.line = "";
  reader.at++;
  return true;
}

/** Takes the spaces at the end of a line away. */
function trimSpaces(line: string): string {
  let end = line.length;
  while (line[end - 1] === " ") end--;
  return line.slice(0, end);
}

/** Reads a mark after a backslash as text. */
function readEscape(reader: InlineReader): boolean {
  const { src, at } = reader;
  const next = src[at + 1];
  if (next === undefined || !ESCAPABLE.test(next)) return false;
  reader.at++;
  return addText(reader, at + 2);
}

/** Reads a code span, or its ticks as text when nothing closes them. */
function readCode(reader: InlineReader): boolean {
  const { src, at } = reader;
  const from = endOfRun(src, at);
  const ticks = src.slice(at, from);
  const close = src.indexOf(ticks, from);
  const end = close + ticks.length;
  if (close < 0 || src[end] === "`") return addText(reader, from);
  const code = src.slice(from, close).replace(/\n/g, " ");
  // One space on each side belongs to the marks, so that code can start with a tick.
  const value = /^ .*[^ ].* $/.test(code) ? code.slice(1, -1) : code;
  return addNode(reader, { type: "code", value }, end);
}

/** The words and the target of a link or an image. */
interface LinkParts extends LinkTarget {
  /** What stands in the square brackets, not read yet. */
  words: string;
}

/** Finds the parts of a link whose `[` stands at `open`. */
function linkPartsAt({ src, memory }: InlineReader, open: number): LinkParts | undefined {
  const close = closingBracket(src, open, memory);
  const target = close > 0 ? readTarget(src, close + 1) : undefined;
  return target && { ...target, words: src.slice(open + 1, close) };
}

/** Reads an image. One with an address that is not safe leaves its words. */
function readImage(reader: InlineReader): boolean {
  const { src, at, depth } = reader;
  const image = src[at + 1] === "[" ? linkPartsAt(reader, at + 1) : undefined;
  if (!image) return false;
  const url = safeUrl(image.href);
  const alt = textOf(readAll(image.words, depth + 1));
  const node: MarkdownInline =
    url === undefined ? { type: "text", value: alt } : { type: "image", src: url, alt, title: image.title };
  return addNode(reader, node, image.end);
}

/** Reads a link. One with an address that is not safe leaves its words, formatted as they were. */
function readLink(reader: InlineReader): boolean {
  const link = linkPartsAt(reader, reader.at);
  if (!link) return false;
  const children = readAll(link.words, reader.depth + 1);
  const href = safeUrl(link.href);
  if (href !== undefined)
    return addNode(reader, { type: "link", href, title: link.title, children }, link.end);
  endText(reader);
  reader.nodes.push(...children);
  reader.at = link.end;
  return true;
}

/** Reads an address in angle brackets, such as `<https://…>`. */
function readAngleUrl(reader: InlineReader): boolean {
  const match = ANGLE_URL.exec(reader.src.slice(reader.at));
  const url = match?.[1];
  const href = url === undefined ? undefined : safeUrl(url);
  if (href === undefined) return false;
  return addNode(reader, linkToItself(href, url!), reader.at + match![0].length);
}

/** Reads an address that stands in the text without any marks. */
function readBareUrl(reader: InlineReader): boolean {
  const { src, at } = reader;
  if (isWord(src[at - 1])) return false;
  const url = BARE_URL.exec(src.slice(at))?.[0];
  return url !== undefined && addNode(reader, linkToItself(url, url), at + url.length);
}

/** Makes a link that shows its own address. */
const linkToItself = (href: string, text: string): MarkdownInline => ({
  type: "link",
  href,
  children: [{ type: "text", value: text }],
});

/** Reads bold, italic or struck text, trying the longest mark first. Without an end the marks are text. */
function readMarked(reader: InlineReader): boolean {
  const { src, at } = reader;
  const char = src[at]!;
  const from = endOfRun(src, at);
  if (canOpen(src, at, from)) {
    for (const length of char === "~" ? [2] : [3, 2, 1]) {
      if (length <= from - at && readPair(reader, char.repeat(length))) return true;
    }
  }
  return addText(reader, from);
}

/** Tells whether a run of marks can open something: a word follows, and `_` does not stand inside one. */
function canOpen(src: string, at: number, end: number): boolean {
  const next = src[end];
  if (next === undefined || /\s/.test(next)) return false;
  return src[at] !== "_" || !isWord(src[at - 1]);
}

/** Reads the text between a mark and the one that closes it. */
function readPair(reader: InlineReader, mark: string): boolean {
  const { src, depth, memory } = reader;
  const from = reader.at + mark.length;
  const close = closingMark(src, from, mark, memory);
  if (close < 0) return false;
  const children = readAll(src.slice(from, close), depth + 1);
  return addNode(reader, markedNode(mark, children), close + mark.length);
}
