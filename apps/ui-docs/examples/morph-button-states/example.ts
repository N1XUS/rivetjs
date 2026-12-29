import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: States",
  summary: "Every status side by side, and a button that cannot be pressed.",
  tags: ["morph-button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#done", "data-status", "done"] },
    { attr: ["#failed", "data-status", "failed"] },
    { expect: ["#failed [data-slot='morph-button-error']", "No connection."] },
    { attr: ["#disabled button", "disabled", ""] },
  ],
});
