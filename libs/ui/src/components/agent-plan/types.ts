/** How a step stands, or the plan as a whole. */
export type AgentPlanStatus = "pending" | "running" | "waiting" | "done" | "failed";

/** One step of the work, which may consist of smaller ones. */
export interface AgentPlanStep {
  /** Tells this step from the others in its list. */
  id: string;
  /** What the step does, in a few words. */
  title: string;
  /** How the step stands. The app changes it, the plan shows it. */
  status: AgentPlanStatus;
  /** One line under the title: what is happening, or why it failed. */
  detail?: string;
  /** How much of it is done, from 0 to 1, for its bar. @default the share of finished sub-steps */
  progress?: number;
  /** Smaller steps, shown while this one is running, waiting or failed. */
  steps?: readonly AgentPlanStep[];
}
