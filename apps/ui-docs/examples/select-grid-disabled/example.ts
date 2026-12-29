import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Disabled",
  summary: "One picture that cannot be selected, and below it a grid that only shows its selection.",
  tags: ["select-grid"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-key='dune']", "disabled", ""] },
    { click: "#locked [data-key='bloom']" },
    { attr: ["#locked [data-key='bloom']", "aria-pressed", "false"] },
    { click: "[data-key='pine']" },
    { attr: ["[data-key='pine']", "aria-pressed", "true"] },
  ],
});
