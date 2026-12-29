import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Controlled",
  summary: "The list folds by a signal of the app. A Stop button stands beside the title.",
  tags: ["agent-plan", "button"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#build button[aria-expanded=true]" },
    { click: "#fold" },
    { matches: "#build button[aria-expanded=false]" },
    { click: "#stop" },
    { matches: "#build[data-status=waiting]" },
  ],
});
