import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Checkpoint: Custom Layout",
  summary: "A name instead of a time, a line up to the button, and an icon of its own.",
  tags: ["checkpoint"],
  status: "experimental",
  frame: { height: 260, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#back" }, { expect: ["#back", "Undo"] }],
});
