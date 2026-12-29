import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Custom layout",
  summary: "The parts in another order: the buttons first, the settings below, and a line of the app from the plan.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#total", "35 min"] },
    { press: ["[data-watering-row='lawn']", "ArrowRight"] },
    { expect: ["#total", "36 min"] },
    { click: ".watering-zones__gear" },
    { expect: [".watering-zones__settings", "Between zones"] },
    { click: ".watering-zones__go" },
    { expect: ["#garden .watering-zones__go", "Turn off the water"] },
  ],
});
