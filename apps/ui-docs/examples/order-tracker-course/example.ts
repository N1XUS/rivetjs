import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: From the shelf to the door",
  summary: "Next step takes the parcel along its way, and the window gets narrower. Traffic and an empty flat are states like any other.",
  tags: ["order-tracker", "card", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-order-title]", "Packing your order"] },
    { click: "#next" },
    { matches: "[data-slot='order-tracker'][data-parcel=packed]" },
    { click: "#next" },
    { expect: ["[data-order-title]", "On the way"] },
    { click: "#next" },
    { expect: ["[data-order-detail]", "4 stops before you"] },
    { click: "#late" },
    { matches: "[data-slot='order-tracker'][data-status=late]" },
    { expect: ["[data-order-note]:first-child", "40 minutes later, traffic"] },
    { click: "#nobody" },
    { expect: ["[data-order-stop]:last-child", "Shop"] },
    { click: "#again" },
    { expect: ["[data-order-title]", "On the way"] },
    { click: "#next" },
    { click: "#next" },
    { matches: "[data-slot='order-tracker'][data-parcel=delivered]" },
  ],
});
