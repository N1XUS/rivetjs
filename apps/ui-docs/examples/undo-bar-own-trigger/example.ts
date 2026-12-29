import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: Your Own Trigger",
  summary: "A button of the row that is not an UndoBar.Trigger folds it, and gets the focus back after Undo.",
  tags: ["undo-bar", "button"],
  status: "experimental",
  frame: { height: 200, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#archive", "Enter"] },
    { attr: ["#letter", "data-state", "pending"] },
    { focused: "#letter [data-slot='undo-bar-undo']" },
    { key: "Enter" },
    { attr: ["#letter", "data-state", "idle"] },
    { focused: "#archive" },
  ],
});
