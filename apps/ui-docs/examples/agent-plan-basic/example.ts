import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Usage",
  summary: "A simulated run: steps start, show their sub-steps and finish. The beam runs as long as the plan does.",
  tags: ["agent-plan", "border-beam"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#plan [data-slot=agent-plan-item][data-status=running]" },
    { matches: "#plan[data-status=done]" },
    { expect: ["#plan [data-slot=agent-plan-count]", "Done"] },
    { click: "#plan-again" },
    { matches: "#plan[data-status=running]" },
  ],
});
