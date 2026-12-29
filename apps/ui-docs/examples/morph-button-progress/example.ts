import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Progress in words",
  summary: "The count of files in place of a percentage. A screen reader hears the same words.",
  tags: ["morph-button", "progress-bar"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#upload button" },
    { attr: ["#upload", "data-status", "pending"] },
    { attr: ["#upload", "data-status", "done"] },
    { attr: ["#upload", "data-status", "idle"] },
  ],
});
