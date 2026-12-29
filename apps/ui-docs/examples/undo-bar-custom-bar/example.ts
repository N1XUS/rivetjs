import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: Custom Bar",
  summary: "A picture of your own in place of the clock, and a button for people who do not want to wait.",
  tags: ["undo-bar"],
  status: "experimental",
  frame: { height: 200, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Delete voice note']" },
    { attr: ["#note", "data-state", "pending"] },
    { click: "#note [data-slot='undo-bar-undo']" },
    { expect: ["#log", "Taken back"] },
    { click: "[aria-label='Delete voice note']" },
    { click: "#note [data-slot='undo-bar-commit']" },
    { attr: ["#note", "data-state", "gone"] },
    { expect: ["#log", "Deleted for good"] },
  ],
});
