import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Custom Item",
  summary: "The order counts: a number in place of the check mark, a ring on what is not selected yet.",
  tags: ["select-grid"],
  status: "experimental",
  frame: { height: 320, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-key='tide']" },
    { expect: ["[data-key='tide'] [data-slot='select-grid-check']", "2"] },
    { click: "[data-key='pine']" },
    { expect: ["[data-key='tide'] [data-slot='select-grid-check']", "1"] },
  ],
});
