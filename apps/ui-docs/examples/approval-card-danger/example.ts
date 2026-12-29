import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Danger",
  summary: "A step that cannot be undone: red tile, red button, and a label that says what happens.",
  tags: ["approval-card", "description-list"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#remove[data-tone=danger] .button--danger" },
    { click: "#remove .approval-card__action--start" },
    { matches: "#remove[data-status=rejected]" },
  ],
});
