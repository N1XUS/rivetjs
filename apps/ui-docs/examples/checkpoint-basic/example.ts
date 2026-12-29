import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Checkpoint: Usage",
  summary: "Go back to the point before the trip got cheaper. The later messages fold under the line and can be brought back.",
  tags: ["checkpoint"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=checkpoint-action]" },
    { expect: ["[data-slot=checkpoint-text]", "3 messages set aside"] },
    { click: "[data-slot=checkpoint-action]" },
    { expect: ["[data-slot=checkpoint-text]", "Saved at 14:02"] },
  ],
});
