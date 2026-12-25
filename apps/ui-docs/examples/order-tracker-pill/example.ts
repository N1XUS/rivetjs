import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Inside a LivePill",
  summary: "Small, it says where the order is and when it comes. Tap it, or pull it down, and the whole tracker opens.",
  tags: ["order-tracker", "live-pill", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#step" },
    { expect: ["#order [data-scene-name=small]", "Nearby"] },
    { click: "[aria-label='Show the order']" },
    { attr: ["#order", "data-scene", "open"] },
    { expect: ["#order [data-order-title]", "Nearby"] },
    { click: "#step" },
    { matches: "#order [data-slot='order-tracker'][data-parcel=delivered]" },
    { click: "[aria-label='Hide the order']" },
    { attr: ["#order", "data-scene", "small"] },
  ],
});
