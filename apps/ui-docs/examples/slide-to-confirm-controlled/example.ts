import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Controlled",
  summary: "Another amount starts the bar again. The button below ends it from outside.",
  tags: ["slide-to-confirm", "segment", "button"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    // First from outside: nothing has touched the bar yet.
    { click: "#elsewhere" },
    { attr: ["[data-slot='slide-to-confirm']", "data-state", "done"] },
    { click: "[data-slot='segment'] >> text=$50" },
    { attr: ["[data-slot='slide-to-confirm']", "data-state", null] },
    { name: ["[role='slider']", "Slide to give $50"] },
    { swipe: ["[role='slider']", 400, 0] },
    { attr: ["[data-slot='slide-to-confirm']", "data-state", "done"] },
    { expect: ["#state", "State: done"] },
  ],
});
