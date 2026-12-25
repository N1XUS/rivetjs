import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: From parts",
  summary: "The same plan written as markup, always open, with own content in a step.",
  tags: ["agent-plan", "description-list"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#trip .agent-plan__item[data-status=waiting] .button" },
    { absent: "#trip button[aria-expanded]" },
    { click: "#trip .agent-plan__item[data-status=waiting] .button" },
    { matches: "#trip .agent-plan__item:nth-child(2)[data-status=done]" },
  ],
});
