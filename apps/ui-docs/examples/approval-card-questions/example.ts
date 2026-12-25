import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: Questions",
  summary: "Three questions, one at a time: pick one, pick several, or write your own answer.",
  tags: ["approval-card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".approval-card__action--primary:disabled" },
    { click: "#setup [data-approval-question=database] .approval-card__option:nth-of-type(1) label" },
    { matches: "[data-approval-question=extras][data-open=true]" },
    { click: "#setup [data-approval-question=extras] .approval-card__option:nth-of-type(1) label" },
    { click: "#setup .approval-card__action--primary" },
    { fill: ["[data-approval-question=name] input", "harbor-notes"] },
    { press: ["[data-approval-question=name] input", "Enter"] },
    { matches: "#setup[data-status=answered]" },
    { expect: ["#setup .approval-card__result-text", "harbor-notes"] },
  ],
});
