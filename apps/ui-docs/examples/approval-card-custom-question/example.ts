import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Custom option",
  summary: "One option carries a badge. It is still a radio button with its name and its keys.",
  tags: ["approval-card", "chip"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#plan [data-slot=chip]", "Recommended"] },
    { click: "#plan .approval-card__option:nth-of-type(2) label" },
    { matches: "#plan input[value=team]:checked" },
    { click: "#plan .approval-card__action--primary" },
    { matches: "#plan[data-status=answered]" },
  ],
});
