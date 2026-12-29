import type { TerminalOutput } from "@rivetjs/cdk/terminal";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { TerminalLabels } from "./labels.ts";

/** How the command stands. The app says so, nothing is started or stopped here. */
export type TerminalStatus = "running" | "passed" | "failed" | "stopped";

/** What a component of yours inside `Terminal` can read. All of it is live. */
export interface TerminalState {
  /** How the command stands right now. */
  status: () => TerminalStatus;
  /** The words of the head: `title`, or the label of the status. */
  title: () => string;
  /** The command as it was typed, if the app gave it. */
  command: () => string | undefined;
  /** The lines that are shown, and how many were left out before them. */
  output: () => TerminalOutput;
  /** Written for the locale, or nothing while the app does not say how long it takes. */
  duration: () => string | undefined;
  /** Whether the output is open or folded into the head. */
  isExpanded: () => boolean;
}

/** What the root shares with its parts, more than an app gets. */
export interface TerminalContextValue extends TerminalState {
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof TerminalLabels>(key: K) => TerminalLabels[K];
  /** How many lines are seen at once. */
  visibleLines: () => number;
  /** Language that numbers are written in. */
  locale: string;
}

export const TerminalContext = createContext<TerminalContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useTerminalContext = (part: string): TerminalContextValue => {
  const context = useContext(TerminalContext);
  if (!context) throw new Error(`${part} outside Terminal`);
  return context;
};

/** State of the command, for your own parts inside a `Terminal`. */
export const useTerminal = (): TerminalState => useTerminalContext("useTerminal()");
