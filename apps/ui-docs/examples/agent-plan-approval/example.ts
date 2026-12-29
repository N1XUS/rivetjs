import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Wait for a person",
  summary: "The plan stops at a step that needs a yes. The beam rests until the card is answered, then the plan goes on.",
  tags: ["agent-plan", "approval-card", "border-beam"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#release[data-status=waiting]" },
    { matches: "#release .effect-beam[data-active=false]" },
    { click: "#release-card .approval-card__action--primary" },
    { matches: "#release-card[data-status=approved]" },
    { matches: "#release[data-status=running]" },
    { matches: "#release[data-status=done]" },
  ],
});
