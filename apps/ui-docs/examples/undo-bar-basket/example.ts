import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: A basket with pictures",
  summary: "Tall rows with a stepper. The total follows at once and comes back with the row.",
  tags: ["undo-bar", "number-stepper", "card", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#total", "€137"] },
    { click: "[aria-label='Remove Desk lamp']" },
    { expect: ["#total", "€48"] },
    { click: "#lamp [data-slot='undo-bar-undo']" },
    { expect: ["#total", "€137"] },
    { click: "#mug [data-slot='number-stepper-increment-button']" },
    { expect: ["#total", "€155"] },
  ],
});
