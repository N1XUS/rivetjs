import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Three answers",
  summary: "Two ways to say yes. The buttons are yours, and the answer knows which one was pressed.",
  tags: ["approval-card", "button"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#deploy .approval-card__footer button:nth-child(3)" },
    { matches: "#deploy[data-status=approved] [data-words='Always allowed']" },
    { matches: "#deploy [data-words='db:migrate, any time']" },
  ],
});
