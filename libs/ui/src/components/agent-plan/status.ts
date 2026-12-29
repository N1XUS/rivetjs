import type { AgentPlanStatus, AgentPlanStep } from "./types.ts";

export const NO_STEPS: readonly AgentPlanStep[] = [];

/** What decides about a whole plan as soon as one step has it, the most urgent first. */
const URGENT = ["failed", "waiting", "running"] as const;

/** Status of a whole plan: a failed or waiting step wins, then a running one; done once every step is. */
export const agentPlanStatus = (steps: readonly Pick<AgentPlanStep, "status">[]): AgentPlanStatus => {
  const urgent = URGENT.find((status) => steps.some((step) => step.status === status));
  if (urgent) return urgent;
  return steps.length > 0 && steps.every((step) => step.status === "done") ? "done" : "pending";
};

/** Counts the finished steps of a list, without looking into their sub-steps. */
export const countDone = (steps: readonly AgentPlanStep[]): number =>
  steps.filter((step) => step.status === "done").length;

/** How much of a step is done, from 0 to 1: its own number, or the share of finished sub-steps. */
export const progressOf = (step: AgentPlanStep): number => {
  if (step.status === "done") return 1;
  const subSteps = step.steps ?? NO_STEPS;
  const share = step.progress ?? (subSteps.length ? countDone(subSteps) / subSteps.length : 0);
  return Math.min(1, Math.max(0, share));
};
