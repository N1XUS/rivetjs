/** How a helper stands, in the same five words that `AgentPlan` has. */
export type SubagentStatus = "pending" | "running" | "waiting" | "done" | "failed";

/** One helper of the run. The app owns it and passes a new one for each change. */
export interface Subagent {
  /** Tells the helpers apart, so that a row stays the same. */
  id: string;
  /** The name of the helper, at the start of its row. */
  name: string;
  /** How the helper stands at this moment. */
  status: SubagentStatus;
  /** What it does now, or what it found. */
  detail?: string;
}

/** These speak for the whole card as soon as one helper has them, the first one before the others. */
const FIRST_TO_SAY = ["running", "failed", "waiting"] as const;

/** How all of them stand: at work as long as one is, then whoever needs somebody, done when each one is. */
export const subagentsStatus = (agents: readonly Pick<Subagent, "status">[]): SubagentStatus => {
  const loudest = FIRST_TO_SAY.find((status) => agents.some((agent) => agent.status === status));
  if (loudest) return loudest;
  return agents.length > 0 && agents.every((agent) => agent.status === "done") ? "done" : "pending";
};
