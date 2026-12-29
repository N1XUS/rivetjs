import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RunNotice: Limit",
  summary: "A moment is written for the locale. The one button offers another model.",
  tags: ["run-notice"],
  status: "experimental",
  frame: { height: 150, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=run-notice-text]", "2:05"] }, { click: "[data-slot=run-notice-action]" }, { absent: "[data-slot=run-notice][data-open]" }],
});
