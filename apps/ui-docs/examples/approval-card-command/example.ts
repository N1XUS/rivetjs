import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Usage",
  summary: "Allow the command once, then press Undo. The parts of it that can do harm stand out.",
  tags: ["approval-card"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#approval .approval-card__risk", "--env production"] },
    { click: "#approval .approval-card__action--primary" },
    { matches: "#approval[data-status=approved] .approval-card__fold[inert]" },
    { matches: "#approval [data-words='Allowed once']" },
    { click: "#approval .approval-card__undo button" },
    { matches: "#approval[data-status=pending] [data-words='Run this on production?']" },
  ],
});
