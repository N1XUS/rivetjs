import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Only a timer",
  summary: "No pump, no map: zones and pauses by time.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".watering-zones__line", "5:00"] },
    { click: ".watering-zones__gear" },
    { attr: [".watering-zones__gear", "aria-expanded", "true"] },
    { expect: ["#garden", "Between zones"] },
    { click: "#garden .watering-zones__setting:nth-child(2) [slot='decrement']" },
    { expect: ["#garden", "No pause"] },
  ],
});
