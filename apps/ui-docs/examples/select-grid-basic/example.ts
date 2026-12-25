import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Usage",
  summary: "Hold a picture, or swipe sideways, then sweep over the ones you want.",
  tags: ["select-grid"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-key='pine']", 180, 0] },
    { expect: ["#select-count", "3 selected"] },
    { attr: ["[data-key='bloom']", "aria-pressed", "true"] },
    { swipe: ["[data-key='tide']", 0, 90, { hold: 500 }] },
    { expect: ["#select-count", "5 selected"] },
    { press: ["[data-key='pine']", "Escape"] },
    { expect: ["#select-count", "Nothing selected"] },
    { key: "Shift+ArrowRight" },
    { expect: ["#select-count", "2 selected"] },
    { tap: "[data-key='pine']" },
    { expect: ["#select-count", "1 selected"] },
  ],
});
