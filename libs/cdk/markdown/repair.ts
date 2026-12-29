import { FENCE } from "./lines.ts";

const MARKS = ["**", "__", "~~"];

/** A mark that is still open, with its place in the text. */
interface OpenMark {
  /** The place of the last one without a partner. */
  at: number;
  /** The mark itself, which also closes it. */
  mark: string;
}

/**
 * Closes the marks that a block still leaves open while it arrives, so that people see bold words and not `**`. An open code block
 * needs no repair: it runs to the end of the source.
 */
export function closeOpenMarks(block: string): string {
  if (FENCE.test(block.split("\n", 1)[0]!)) return block;
  const ticks = block.match(/(?<!\\)`/g)?.length ?? 0;
  const isInCode = ticks % 2 === 1;
  const readable = isInCode ? block.slice(0, block.lastIndexOf("`")) : block;

  let text = block;
  let closers = isInCode ? "`" : "";
  for (const { at, mark } of openMarks(readable)) {
    const isLast = /^\s*$/.test(text.slice(at + mark.length));
    // Nothing came after it yet: an empty bold part would flash.
    if (!closers && isLast) text = text.slice(0, at);
    else closers += mark;
  }
  // `**bold **` is not bold, so the closers go before the spaces. In code the spaces count.
  if (!closers || isInCode) return text + closers;
  const end = text.length - /\s*$/.exec(text)![0].length;
  return text.slice(0, end) + closers + text.slice(end);
}

/** Finds the marks without a partner, the innermost first. Marks in finished code spans do not count. */
function openMarks(text: string): OpenMark[] {
  const readable = text.replace(/`[^`]*`/g, (code) => " ".repeat(code.length));
  const open: OpenMark[] = [];
  for (const mark of MARKS) {
    const places = placesOf(mark, readable);
    if (places.length % 2 === 1) open.push({ at: places[places.length - 1]!, mark });
  }
  return open.sort((a, b) => b.at - a.at);
}

/** Finds all places of a mark that has no backslash before it. */
function placesOf(mark: string, text: string): number[] {
  const places: number[] = [];
  for (let at = text.indexOf(mark); at >= 0; at = text.indexOf(mark, at + mark.length)) {
    if (text[at - 1] !== "\\") places.push(at);
  }
  return places;
}
