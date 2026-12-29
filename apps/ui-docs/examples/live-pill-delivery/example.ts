import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Delivery",
  summary: "An order that goes through its scenes by itself; the bike, the courier and the text travel between them.",
  tags: ["live-pill", "progress-bar", "animated-number", "button"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#order-start" },
    { attr: ["#order", "data-scene", "cooking"] },
    { attr: ["#order", "data-scene", "riding"] },
    { attr: ["#order", "data-scene", "near"] },
    { attr: ["#order", "data-scene", "door"] },
    { click: "[aria-label='I am coming']" },
    { attr: ["#order", "data-scene", "done"] },
    { expect: ["#order [role='status']", "Delivered"] },
  ],
});
