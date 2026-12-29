import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { AgentPlanLabels } from "./labels.ts";
import type { AgentPlanStatus, AgentPlanStep } from "./types.ts";

/** How the plan stands, for a component of yours inside it. */
interface AgentPlanState {
  /** How the plan stands as a whole. */
  status: () => AgentPlanStatus;
  /** How many steps are finished. */
  completed: () => number;
  /** How many steps there are at all. */
  total: () => number;
  /** The steps the app passed, empty when it draws parts. */
  steps: () => readonly AgentPlanStep[];
}

/** What the root shares with its parts, more than an app gets. */
export interface AgentPlanContextValue extends AgentPlanState {
  /** What the plan is for, for the header to draw. */
  title: () => Content;
  /** Runs a failed step again; undefined when the app cannot. */
  onRetry: () => ((step: AgentPlanStep) => void) | undefined;
  /** Whether the header folds the list away. */
  isCollapsible: boolean;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof AgentPlanLabels>(key: K) => AgentPlanLabels[K];
}

export const AgentPlanContext = createContext<AgentPlanContextValue | null>(null);

/** The sub-steps of the item around, for a list inside it. `null` outside an item. */
export const SubStepsContext = createContext<(() => readonly AgentPlanStep[]) | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const usePlan = (part: string): AgentPlanContextValue => {
  const plan = useContext(AgentPlanContext);
  if (!plan) throw new Error(`${part} must be rendered inside AgentPlan.`);
  return plan;
};

/** How the plan around stands, for a component of yours inside `AgentPlan`. */
export const useAgentPlan = (): AgentPlanState => usePlan("useAgentPlan");
