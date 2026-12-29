import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Custom styles",
  summary: "No card around it, thicker bars and smaller marks, by classes and variables.",
  tags: ["agent-plan"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#move .agent-plan__segment[data-status=running]" }],
});
