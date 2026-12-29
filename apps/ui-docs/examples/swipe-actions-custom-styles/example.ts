import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeActions: Custom Styles",
  summary: "Wider actions in their own colours. A long swipe only opens the row.",
  tags: ["swipe-actions"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#plant p", -300, 0] },
    { attr: ["#plant", "data-open", "end"] },
    { expect: ["#plant-status", "Open"] },
    { click: "#plant [data-swipe-action-label]:has-text('Remind me')" },
    { expect: ["#plant-status", "Tomorrow at nine"] },
  ],
});
