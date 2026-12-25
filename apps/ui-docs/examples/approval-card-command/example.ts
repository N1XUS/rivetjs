import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Usage",
  summary: "A shell command waits for a yes. Approve stays busy until the command has started, then the card folds into one line.",
  tags: ["approval-card"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".approval-card[data-status=pending] .approval-card__content" },
    { click: ".approval-card__action--primary" },
    { matches: ".approval-card__fold[aria-busy=true]" },
    { matches: ".approval-card[data-status=approved] [data-slot=approval-card-result][data-open=true]" },
  ],
});
