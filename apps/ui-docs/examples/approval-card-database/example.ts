import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Request changes",
  summary: "A database change with its details in a table. Approve it, reject it, or ask for changes.",
  tags: ["approval-card", "table"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#change table, #change [role=grid]" },
    { click: "#change .approval-card__action:nth-child(2)" },
    { matches: "#change[data-status=changes-requested]" },
    { expect: ["#change .approval-card__result-text", "Changes requested"] },
  ],
});
