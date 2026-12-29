/** What a colour means. No tone = the colour of ordinary output. */
export type TerminalTone = "accent" | "success" | "warning" | "danger";

/** A piece of a line whose letters all look the same. */
export interface TerminalSpan {
  /** The letters of this piece, without any codes. */
  readonly text: string;
  /** What its colour means, missing for ordinary output. */
  readonly tone?: TerminalTone;
  /** Whether the command printed it in bold. */
  readonly isStrong?: boolean;
}

/** One line of the output, ready to be drawn. */
export interface TerminalLine {
  /** The whole line as plain text, without any codes. */
  readonly text: string;
  /** What the colour of the whole line means. */
  readonly tone?: TerminalTone;
  /** The parts of `text`, when they do not all look the same. */
  readonly spans?: readonly TerminalSpan[];
}

/** How the text that comes next looks, set by the codes before it. */
export type TerminalStyle = Omit<TerminalSpan, "text">;

/** What the next chunk goes on from, because a chunk may end anywhere. */
export interface TerminalRest {
  /** The look that was switched on last and still holds. */
  readonly style?: TerminalStyle;
  /** The beginning of a code whose end has not come yet. */
  readonly code?: string;
  /** The last line has no end yet, so text is added to it. */
  readonly isOpen?: boolean;
  /** The next text is written over the last line. */
  readonly isReturned?: boolean;
}

/** What a command has printed, as plain data that fits into a signal and into a page. */
export interface TerminalOutput {
  /** The lines that are kept, from old to new. */
  readonly lines: readonly TerminalLine[];
  /** How many lines were dropped at the start. */
  readonly hidden: number;
  /** What the next chunk goes on from. */
  readonly rest?: TerminalRest;
}

/** How much of the output is kept, so that a long run stays small. */
export interface TerminalLimits {
  /** How many of the last lines are kept. @default 1000 */
  maxLines?: number;
  /** Characters kept of one line. @default 2000 */
  maxLineLength?: number;
}
