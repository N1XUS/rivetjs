import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Custom styles",
  summary: "Tighter corners and another colour for the tile, by classes and variables.",
  tags: ["approval-card"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#invite.approval-card" }, { click: "#invite .approval-card__action--primary" }, { matches: "#invite[data-status=approved]" }],
});
