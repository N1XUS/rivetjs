import { EMPTY_OUTPUT, lastLines, readOutput } from "@rivetjs/cdk/terminal";
import type { TerminalLine, TerminalOutput } from "@rivetjs/cdk/terminal";

/** What an app may pass as `output`: a text, lines of its own, or the value `writeOutput` keeps. */
export type TerminalOutputValue = string | readonly (string | TerminalLine)[] | TerminalOutput;

/** Turns what the app passed into lines, and keeps the last `maxLines` of them. */
export const toOutput = (given: TerminalOutputValue | undefined, maxLines: number): TerminalOutput => {
  if (given === undefined) return EMPTY_OUTPUT;
  if (typeof given === "string") return readOutput(given, { maxLines });
  if (!("lines" in given)) return lastLines(given, 0, maxLines);
  return given.lines.length > maxLines ? lastLines(given.lines, given.hidden, maxLines) : given;
};
