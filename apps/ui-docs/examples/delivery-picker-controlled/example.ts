import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Controlled",
  summary: "A signal of the app holds the choice. For members the days cost nothing.",
  tags: ["delivery-picker", "button", "switch"],
  status: "experimental",
  frame: { height: 470 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#cheap" },
    { expect: ["#choice", "2026-12-30, noon"] },
    { click: "[role=switch], [data-slot='switch']" },
    { expect: ["[data-delivery-cost]", "Free"] },
  ],
});
