import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Headings",
  summary: "A line across all columns, with a button of its own that selects the month.",
  tags: ["select-grid", "button"],
  status: "experimental",
  frame: { height: 480, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "button:has-text('Select'):near(:text('December'))" },
    { attr: ["[data-key='pine']", "aria-pressed", "true"] },
    { attr: ["[data-key='tide']", "aria-pressed", "true"] },
    { attr: ["[data-key='cactus']", "aria-pressed", "false"] },
    { press: ["[data-key='tide']", "ArrowDown"] },
    { focused: "[data-key='cactus']" },
  ],
});
