import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectionActions: Selected text only",
  summary: "Without picking whole sentences, for a text people read and copy.",
  tags: ["selection-actions"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ dblclick: ".selection-actions__content em" }, { click: ".selection-actions__action" }, { expect: ["p.text-muted", "Kept: never"] }],
});
