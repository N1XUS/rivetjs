import { TerminalCommand, TerminalDuration, TerminalHeader, TerminalMark, TerminalTitle } from "./header.tsx";
import type { TerminalHeaderProps } from "./header.tsx";
import { TerminalLinePart, TerminalOutputPart } from "./output.tsx";
import type { TerminalLineProps, TerminalOutputProps } from "./output.tsx";
import { TerminalRoot } from "./root.tsx";
import type { TerminalRootProps } from "./root.tsx";

/** What a command prints, in a card that folds when it passed. */
export const Terminal = Object.assign(TerminalRoot, {
  Root: TerminalRoot,
  Header: TerminalHeader,
  Mark: TerminalMark,
  Title: TerminalTitle,
  Command: TerminalCommand,
  Duration: TerminalDuration,
  Output: TerminalOutputPart,
  Line: TerminalLinePart,
});

/** The props of the parts by name, such as `Terminal["LineProps"]`. */
export type Terminal = {
  Props: TerminalRootProps;
  RootProps: TerminalRootProps;
  HeaderProps: TerminalHeaderProps;
  OutputProps: TerminalOutputProps;
  LineProps: TerminalLineProps;
};

export { terminalVariants } from "../../../styles/src/components/terminal/index.ts";
export type { TerminalVariants } from "../../../styles/src/components/terminal/index.ts";
export { useTerminal } from "./context.ts";
export type { TerminalState, TerminalStatus } from "./context.ts";
export { TerminalCommand, TerminalDuration, TerminalHeader, TerminalMark, TerminalTitle } from "./header.tsx";
export type { TerminalHeaderProps, TerminalMarkProps } from "./header.tsx";
export type { TerminalLabels } from "./labels.ts";
export { TerminalLinePart as TerminalLine, TerminalOutputPart as TerminalOutput } from "./output.tsx";
export type { TerminalLineProps, TerminalLineState, TerminalOutputProps } from "./output.tsx";
export type { TerminalOutputValue } from "./output-value.ts";
export { TerminalRoot } from "./root.tsx";
export type { TerminalRootProps, TerminalRootProps as TerminalProps } from "./root.tsx";
