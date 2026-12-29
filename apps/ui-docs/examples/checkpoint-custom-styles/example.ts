import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Checkpoint: Custom Styles",
  summary: "A plate around the line, and a button without a colour of its own.",
  tags: ["checkpoint"],
  status: "experimental",
  frame: { height: 180, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=checkpoint-line]" }],
});
