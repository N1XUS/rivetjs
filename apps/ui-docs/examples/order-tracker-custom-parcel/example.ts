import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Custom parcel, stops and times",
  summary: "A bike rides instead of the box, the stops are icons, and the time is written in minutes. A stop turns on when the bike gets there.",
  tags: ["order-tracker", "button"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-order-detail]", "in 25 min"] },
    { click: "#next" },
    { expect: ["[data-order-title]", "The food is on its way"] },
    { matches: "[data-order-stop]:nth-child(3)[data-reached] .text-accent" },
  ],
});
