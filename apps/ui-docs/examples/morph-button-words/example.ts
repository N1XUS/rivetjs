import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Other words",
  summary: "Words that have little in common, in two languages: letters hand over to letters, or equal ones travel.",
  tags: ["morph-button", "text-swap", "i18n"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#load button" },
    { attr: ["#load", "data-status", "pending"] },
    { expect: ["#load [role='status']", "Loading"] },
    { click: "#uk button" },
    { expect: ["#uk [role='status']", "Завантаження"] },
    { attr: ["#uk", "data-status", "done"] },
    { attr: ["#uk", "data-status", "idle"] },
    { attr: ["#uk", "data-moving", null] },
  ],
});
