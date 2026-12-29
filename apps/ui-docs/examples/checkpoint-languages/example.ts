import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Checkpoint: Languages",
  summary: "Words and the time of another language.",
  tags: ["checkpoint"],
  status: "experimental",
  frame: { height: 160, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=checkpoint-text]", "Gespeichert um 14:02"] }],
});
