import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Controlled",
  summary: "Three at most: your code decides which selection it takes over.",
  tags: ["select-grid", "button"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "button:has-text('Clear')" },
    { expect: ["#picked", "0 of 3"] },
    { attr: ["[data-key='pine']", "aria-pressed", "false"] },
    { click: "[data-key='pine']" },
    { click: "[data-key='dune']" },
    { click: "[data-key='bloom']" },
    { click: "[data-key='tide']" },
    { expect: ["#picked", "3 of 3"] },
    { attr: ["[data-key='tide']", "aria-pressed", "false"] },
  ],
});
