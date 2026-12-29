import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Controlled",
  summary: "The answer is a signal of the app. The button outside asks again.",
  tags: ["approval-card", "button"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#mail .approval-card__action--primary" },
    { matches: "#mail[data-status=approved]" },
    { click: "#mail-again" },
    { matches: "#mail[data-status=pending]" },
  ],
});
