import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: Tailwind CSS",
  summary: "Square corners, a tint of your colour and a clock that matches.",
  tags: ["undo-bar"],
  status: "experimental",
  frame: { height: 180, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[aria-label='Delete sketch']" }, { attr: ["#sketch", "data-state", "pending"] }],
});
