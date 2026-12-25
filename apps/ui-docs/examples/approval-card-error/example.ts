import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Try again",
  summary: "The first try fails: the card says why, keeps the buttons and works on the second try.",
  tags: ["approval-card"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#publish .approval-card__action--primary" },
    { matches: "#publish [data-slot=approval-card-error][data-open=true]" },
    { click: "#publish .approval-card__action--primary" },
    { matches: "#publish[data-status=approved]" },
  ],
});
