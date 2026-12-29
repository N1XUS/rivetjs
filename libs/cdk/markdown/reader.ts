import type { MarkdownBlock } from "./types.ts";

/**
 * How deep quotes and list entries are read, and how deep links and marks in a line. What is deeper stays text, so that a source like
 * `"> ".repeat(1e5)` from somebody we do not trust cannot overflow the stack.
 */
export const MAX_NESTING = 32;

/** Lines with the place a reader stands at. Each reader takes its block and moves on, or returns nothing. */
export interface Cursor {
  /** All lines of the part that is read. */
  readonly lines: readonly string[];
  /** The line to read next, moved on by the readers. */
  at: number;
}

/** Reads the lines inside a quote or a list entry, one level deeper. */
export type ParseInside = (lines: readonly string[]) => MarkdownBlock[];
