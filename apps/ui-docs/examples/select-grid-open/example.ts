import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Open with a Tap",
  summary: "Tap a picture to see it large. Hold one to select, from then on a tap selects.",
  tags: ["select-grid"],
  status: "experimental",
  frame: { height: 560, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-key='tide']" },
    { attr: ["#large", "alt", "Evening tide"] },
    { attr: ["[data-key='tide']", "aria-pressed", "false"] },
    { swipe: ["[data-key='dune']", 0, 0, { hold: 500 }] },
    { attr: ["[data-key='dune']", "aria-pressed", "true"] },
    { attr: ["#large", "alt", "Evening tide"] },
    { click: "[data-key='pine']" },
    { attr: ["[data-key='pine']", "aria-pressed", "true"] },
    { attr: ["#large", "alt", "Evening tide"] },
  ],
});
