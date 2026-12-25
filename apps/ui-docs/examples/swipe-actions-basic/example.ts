import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeActions: Usage",
  summary: "One row with a pin on the start side and two actions on the end side.",
  tags: ["swipe-actions"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#swipe-basic .swipe-actions__content", -120, 0] },
    { attr: ["#swipe-basic .swipe-actions", "data-open", "end"] },
    { click: "[aria-label='Flag the invoice'] .swipe-actions__action-label" },
    { expect: ["#swipe-basic-status", "Flagged"] },
    { attr: ["#swipe-basic .swipe-actions", "data-open", null] },
    { swipe: ["#swipe-basic .swipe-actions__content", 100, 0] },
    { attr: ["#swipe-basic .swipe-actions", "data-open", "start"] },
    { key: "Escape" },
    { attr: ["#swipe-basic .swipe-actions", "data-open", null] },
  ],
});
