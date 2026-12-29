import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Custom Commit",
  summary: "A face, a link and a mark in every row. The line, the names and opening a row stay.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-branches-row='4be82d1']", "A check failed"] },
    { click: "[data-branches-rows] [data-branches-name=main]" },
    { attr: ["[data-branches-rows] [data-branches-name=main]", "aria-pressed", "true"] },
  ],
});
