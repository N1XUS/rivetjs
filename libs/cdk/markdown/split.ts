import {
  FENCE,
  HEADING,
  interruptsText,
  isBlank,
  isFenceEnd,
  ITEM,
  QUOTE,
  RULE,
  skipBlank,
  toLines,
  UNDERLINE,
} from "./lines.ts";

const CARRIAGE_RETURN = 13;

/** What the block consists of that is being collected, `none` between two blocks. */
type OpenBlock = "none" | "fence" | "list" | "quote" | "text";

/** Hears of a line where all blocks before it are final, and how many there are. */
type OnFinal = (line: number, blocks: number) => void;

/**
 * Cuts a document into the texts of its top-level blocks without reading what is in them. `parseMarkdown` of each one equals its part
 * of `parseMarkdown(source)`, so a renderer can keep finished blocks.
 */
export function splitBlocks(source: string): string[] {
  const blocks: string[] = [];
  scanBlocks(toLines(source), blocks);
  return blocks;
}

/**
 * `splitBlocks` for a source that grows. Finished blocks are kept as the same strings and only the text after them is read again, so a
 * long answer costs O(n) in all. Any other source is cut from the start. Do not change the array it returns.
 */
export function createBlockSplit(): (source: string) => string[] {
  let lastSource = "";
  let lastBlocks: string[] | undefined;
  /** Where the part of the source ends that no later text can change, and how many blocks are in it. */
  let final = { end: 0, blocks: 0 };

  /** Tells whether the final part stands unchanged at the start of this source. */
  const keepsFinal = (source: string): boolean =>
    // `slice` and `===` compare memory; `startsWith` walks over the characters, 50 times slower at 100k.
    source.length >= final.end && source.slice(0, final.end) === lastSource.slice(0, final.end);

  return (source) => {
    if (lastBlocks && source === lastSource) return lastBlocks;
    if (final.blocks === 0 || !keepsFinal(source)) final = { end: 0, blocks: 0 };

    const from = final.end;
    const blocks = lastBlocks?.slice(0, final.blocks) ?? [];
    const rest = source.slice(from);
    const { lines, starts } = linesWithStarts(rest);
    scanBlocks(lines, blocks, (line, count) => {
      const start = starts[line]!;
      // A `\n` may still follow this `\r` and belong to the same line end.
      const isOpenEnd = start === rest.length && rest.charCodeAt(start - 1) === CARRIAGE_RETURN;
      if (!isOpenEnd) final = { end: from + start, blocks: count };
    });
    lastSource = source;
    lastBlocks = blocks;
    return blocks;
  };
}

/** The lines of a text together with their places in it. */
interface PlacedLines {
  /** The lines without the marks that end them. */
  lines: string[];
  /** The place in the text where each line starts. */
  starts: number[];
}

/** Cuts a text into lines and says where each of them starts. */
function linesWithStarts(text: string): PlacedLines {
  const lines: string[] = [];
  const starts: number[] = [];
  const lineEnd = /\r\n?|\n/g;
  let at = 0;
  for (let end = lineEnd.exec(text); end; end = lineEnd.exec(text)) {
    lines.push(text.slice(at, end.index));
    starts.push(at);
    at = lineEnd.lastIndex;
  }
  lines.push(text.slice(at));
  starts.push(at);
  return { lines, starts };
}

/** Collects lines to blocks and adds each finished one to `blocks`. */
function scanBlocks(lines: readonly string[], blocks: string[], onFinal?: OnFinal): void {
  let kind = "none" as OpenBlock;
  let open: string[] = [];
  let fence = "";
  /** The last line somebody has looked ahead to: blocks before it can still change. */
  let peeked = -1;

  /** Finishes the open block, if there is one. */
  const close = (): void => {
    if (open.length) blocks.push(open.join("\n"));
    open = [];
    kind = "none";
  };

  /** Adds a line that is a block of its own. */
  const addAlone = (line: string): void => {
    close();
    blocks.push(line);
  };

  /** Adds a line to a code block, up to the fence that ends it. */
  const addToFence = (line: string): void => {
    open.push(line);
    if (isFenceEnd(line, fence)) close();
  };

  /** Ends the block at an empty line, unless a list or quote goes on after it. Returns the last line it used. */
  const addBlank = (at: number): number => {
    if (kind === "list" || kind === "quote") {
      const next = skipBlank(lines, at);
      peeked = Math.max(peeked, next);
      if (next < lines.length && goesOn(kind, lines[next]!)) {
        for (let i = at; i < next; i++) open.push(lines[i]!);
        return next - 1;
      }
    }
    close();
    return at;
  };

  /** Adds a line to a list or quote. A heading or rule at the margin ends it. */
  const addToContainer = (line: string): void => {
    const isAtMargin = !/^[ \t]/.test(line);
    const endsIt = isAtMargin && (HEADING.test(line) || (RULE.test(line) && !ITEM.test(line)));
    if (endsIt) addAlone(line);
    else open.push(line);
  };

  /** Adds a line to a text, or starts the block it belongs to. */
  const addToText = (line: string): void => {
    const opener = FENCE.exec(line)?.[2];
    if (opener) {
      close();
      kind = "fence";
      fence = opener;
      open.push(line);
      return;
    }
    const isUnderline = kind === "text" && UNDERLINE.test(line);
    if (HEADING.test(line) || (RULE.test(line) && !isUnderline)) return addAlone(line);
    if (kind === "text" && !isUnderline && interruptsText(line)) close();
    if (kind === "none") kind = kindOf(line);
    open.push(line);
    if (isUnderline) close();
  };

  for (let i = 0; i < lines.length; i++) {
    if (kind === "none" && i > 0 && peeked < i) onFinal?.(i, blocks.length);
    const line = lines[i]!;
    if (kind === "fence") addToFence(line);
    else if (isBlank(line)) i = addBlank(i);
    else if (kind === "list" || kind === "quote") addToContainer(line);
    else addToText(line);
  }
  close();
}

/** Tells whether a list or quote goes on with this line after an empty one. */
const goesOn = (kind: "list" | "quote", line: string): boolean =>
  kind === "quote" ? QUOTE.test(line) : ITEM.test(line) || /^[ \t]{2,}\S/.test(line);

/** Says which block a first line of its own opens. */
function kindOf(line: string): OpenBlock {
  if (ITEM.test(line)) return "list";
  return QUOTE.test(line) ? "quote" : "text";
}
