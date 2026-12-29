import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Custom zone",
  summary: "A picture before the name, and a button after the minutes. The lane is still a slider.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 320, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-watering-row='lawn'] .watering-zones__name", "Lawn"] },
    { click: "#off-lawn" },
    { attr: ["[data-watering-row='lawn']", "aria-valuenow", "0"] },
    { click: "#off-lawn" },
    { attr: ["[data-watering-row='lawn']", "aria-valuenow", "15"] },
    { press: ["[data-watering-row='beds']", "ArrowRight"] },
    { attr: ["[data-watering-row='beds']", "aria-valuenow", "21"] },
  ],
});
