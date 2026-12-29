import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Switch: Waiting for the answer",
  summary: "The thumb is over at once, a ring turns in it until the server answers; a no turns it back.",
  tags: ["switch"],
  status: "experimental",
  frame: { height: "sm" },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=description]", "Nobody sees"] }, { click: "[data-slot=switch-content]" }, { expect: ["[data-slot=description]", "Not saved"] }],
});
