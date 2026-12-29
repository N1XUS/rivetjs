import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Custom item",
  summary: "Each step shows the icon of the tool it uses. The mark comes back when the step is done.",
  tags: ["agent-plan", "chip"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#research .agent-plan__marker svg" }, { expect: ["#research [data-slot=chip]", "4 min"] }],
});
