import { applyStyleCode, isPlain, isSameStyle } from "./style.ts";
import type { TerminalLimits, TerminalLine, TerminalOutput, TerminalRest, TerminalStyle } from "./types.ts";

export const EMPTY_OUTPUT: TerminalOutput = { lines: [], hidden: 0 };
const EMPTY_LINE: TerminalLine = { text: "" };

/** A code: colours and the like | a title or a link | one letter. */
const CODE = /\x1b(?:\[([0-9;:?<=>]*)[ -/]*([@-~])|\][^\x07\x1b]*(?:\x07|\x1b\\)|[ -/]*[0-Z\\^-~])/y;
/** A code at the end of a chunk whose own end is still to come. */
const OPEN_CODE = /\x1b(?:\[[0-9;:?<=>]*[ -/]*|\][^\x07\x1b]{0,2000}\x1b?|[ -/]*)?$/;
/** Letters up to the next sign that moves something. A tab is a letter. */
const TEXT = /[^\x00-\x08\x0a-\x1f\x7f]+/y;

/** The output while a chunk is written into it. */
interface Page {
  /** The lines that have an end, from old to new. */
  lines: TerminalLine[];
  /** How many lines were dropped at the start so far. */
  hidden: number;
  /** The line that is written now, nothing right after the end of one. */
  line: TerminalLine | undefined;
  /** How the next letters look, set by the codes before them. */
  style: TerminalStyle;
  /** The next letters are written over the line. */
  isReturned: boolean;
  /** How much is kept, in lines and in letters of a line. */
  readonly limits: Required<TerminalLimits>;
}

/** Adds a chunk to the output and returns a new value; the old one stays as it is. */
export function writeOutput(
  output: TerminalOutput,
  chunk: string,
  { maxLines = 1000, maxLineLength = 2000 }: TerminalLimits = {},
): TerminalOutput {
  const all = (output.rest?.code ?? "") + chunk;
  const end = OPEN_CODE.exec(all)?.index ?? all.length;
  const text = all.slice(0, end);

  const page = openPage(output, { maxLines, maxLineLength });
  for (let at = 0; at < text.length;) at = readNext(page, text, at);

  const rest = restOf(page, all.slice(end));
  if (page.line) page.lines.push(page.line);
  if (page.lines.length > maxLines) dropFirstLines(page);
  return { lines: page.lines, hidden: page.hidden, rest };
}

/** Reads a text that is there already, as one output. */
export const readOutput = (text: string, limits?: TerminalLimits): TerminalOutput =>
  writeOutput(EMPTY_OUTPUT, text, limits);

/** Keeps the last `maxLines` of `lines` and counts the others as hidden. */
export const lastLines = (
  lines: readonly (string | TerminalLine)[],
  hidden = 0,
  maxLines = 1000,
): TerminalOutput => {
  const over = Math.max(0, lines.length - maxLines);
  return { lines: lines.slice(over).map(toLine), hidden: hidden + over };
};

/** Makes a line of a text of the app, whose colour codes count too. */
const toLine = (line: string | TerminalLine): TerminalLine =>
  typeof line === "string" ? (readOutput(line).lines[0] ?? EMPTY_LINE) : line;

/** Goes on from where the last chunk has stopped. */
function openPage({ lines, hidden, rest = {} }: TerminalOutput, limits: Required<TerminalLimits>): Page {
  const kept = [...lines];
  const line = rest.isOpen ? kept.pop() : undefined;
  return { lines: kept, hidden, line, style: rest.style ?? {}, isReturned: !!rest.isReturned, limits };
}

/** Notes what the next chunk has to know. `code` is the beginning of a code without its end. */
const restOf = ({ line, style, isReturned }: Page, code: string): TerminalRest => ({
  ...(!isPlain(style) && { style }),
  ...(code && { code }),
  ...(line && { isOpen: true }),
  ...(isReturned && { isReturned }),
});

/** Reads one sign, one code or a run of letters at `at`, and returns where the next one begins. */
function readNext(page: Page, text: string, at: number): number {
  const sign = text[at]!;
  if (sign === "\n") {
    endLine(page);
    return at + 1;
  }
  if (sign === "\r") {
    page.isReturned = true;
    return at + 1;
  }
  if (sign === "\x1b") {
    const code = matchAt(CODE, text, at);
    if (code?.[2] === "m") page.style = applyStyleCode(page.style, code[1]!);
    return at + (code?.[0].length ?? 1);
  }
  const words = matchAt(TEXT, text, at)?.[0];
  if (words) writeWords(page, words);
  return at + (words?.length ?? 1);
}

/** Finds a pattern that begins exactly at `at`. The pattern must be sticky. */
function matchAt(pattern: RegExp, text: string, at: number): RegExpExecArray | null {
  pattern.lastIndex = at;
  return pattern.exec(text);
}

/** Puts the line to the others, so that the next letters begin a new one. */
function endLine(page: Page): void {
  page.lines.push(page.line ?? EMPTY_LINE);
  page.line = undefined;
  page.isReturned = false;
  // One chunk may bring far more lines than are kept.
  if (page.lines.length > page.limits.maxLines * 2 + 100) dropFirstLines(page);
}

/** Drops the lines at the start that are more than the limit. */
function dropFirstLines(page: Page): void {
  page.hidden += page.lines.splice(0, page.lines.length - page.limits.maxLines).length;
}

/** Writes letters at the end of the line, or over it after a `\r`. */
function writeWords(page: Page, words: string): void {
  const line = (page.isReturned ? undefined : page.line) ?? EMPTY_LINE;
  page.isReturned = false;
  page.line = extendLine(line, words, page.style, page.limits.maxLineLength);
}

/** Adds text to a line, no further than `limit`. */
function extendLine(line: TerminalLine, text: string, style: TerminalStyle, limit: number): TerminalLine {
  const room = limit - line.text.length;
  if (room <= 0) return line;
  const more = text.length > room ? `${text.slice(0, room)}…` : text;
  const all = line.text + more;
  if (!line.spans && isPlain(style)) return { ...line, text: all };

  const spans = [...(line.spans ?? (line.text ? [{ text: line.text }] : []))];
  const last = spans.at(-1);
  if (last && isSameStyle(last, style)) spans[spans.length - 1] = { ...last, text: last.text + more };
  else spans.push({ text: more, ...style });
  return { ...line, text: all, spans };
}
