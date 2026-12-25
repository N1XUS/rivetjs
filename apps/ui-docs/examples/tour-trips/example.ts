import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: Usage",
  summary: "Four steps over a small app. The arrow keys walk, Escape ends it, and the focus goes back to the button.",
  tags: ["tour", "button"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { expect: ["[data-slot=tour-title]", "Find a trip"] },
    { focused: "[data-slot=tour-next]" },
    { click: "[data-slot=tour-next]" },
    { expect: ["[data-slot=tour-title]", "Open the plan"] },
    { key: "ArrowRight" },
    { expect: ["[data-slot=tour-title]", "Plan together"] },
    { key: "ArrowLeft" },
    { expect: ["[data-slot=tour-title]", "Open the plan"] },
    { key: "Escape" },
    { absent: "[data-tour]" },
    { focused: "#start" },
  ],
});
