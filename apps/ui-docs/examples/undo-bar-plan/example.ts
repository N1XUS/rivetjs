import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: Put everything back",
  summary: "Your signals say which rows are deleted. One button folds the finished ones, another brings all of them back.",
  tags: ["undo-bar", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#clear" },
    { attr: ["#passport", "data-state", "pending"] },
    { attr: ["#adapter", "data-state", "pending"] },
    { attr: ["#shoes", "data-state", "idle"] },
    { click: "#back" },
    { attr: ["#passport", "data-state", "idle"] },
    { attr: ["#adapter", "data-state", "idle"] },
    { click: "[aria-label='Delete Walking shoes']" },
    { expect: ["#left", "3 of 4 left"] },
  ],
});
