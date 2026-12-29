import { createContext, useContext } from "@rivetjs/reactivity";

import type { SubagentsLabels } from "./labels.ts";
import type { Subagent, SubagentStatus } from "./status.ts";

/** What a component of yours inside `Subagents` can read. All of it is live. */
export interface SubagentsState {
  /** The helpers, in the order of their rows. */
  agents: () => readonly Subagent[];
  /** How all of them stand, in one word. */
  status: () => SubagentStatus;
  /** How many helpers are done so far. */
  done: () => number;
  /** How many helpers there are in all. */
  total: () => number;
  /** The words of the head: `title`, or the label of the status. */
  title: () => string;
  /** Whether the list is open or folded into the head. */
  isExpanded: () => boolean;
}

/** What the root shares with its parts, more than an app gets. */
export interface SubagentsContextValue extends SubagentsState {
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof SubagentsLabels>(key: K) => SubagentsLabels[K];
  /** Starts a helper again. Missing when the app does not offer it, then there is no button. */
  retry: ((agent: Subagent) => void) | undefined;
}

export const SubagentsContext = createContext<SubagentsContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useSubagentsContext = (part: string): SubagentsContextValue => {
  const context = useContext(SubagentsContext);
  if (!context) throw new Error(`${part} outside Subagents`);
  return context;
};

/** State of the helpers, for your own parts inside a `Subagents`. */
export const useSubagents = (): SubagentsState => useSubagentsContext("useSubagents()");
