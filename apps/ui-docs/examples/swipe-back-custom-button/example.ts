import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeBack: Custom Button",
  summary: "A link instead of our button, and a button of the app that saves and goes back.",
  tags: ["swipe-back", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#shelf a[data-slot='swipe-back-button']", "href", "#shelf"] },
    { click: "#shelf button:has-text('Done')" },
    { attr: ["#shelf", "data-open", null] },
    { expect: ["#shelf-status", "Saved"] },
    { click: "#shelf button:has-text('Shelf in the hall')" },
    { click: "#shelf a[data-slot='swipe-back-button']" },
    { attr: ["#shelf", "data-open", null] },
    { expect: ["#shelf-status", "Not changed"] },
  ],
});
