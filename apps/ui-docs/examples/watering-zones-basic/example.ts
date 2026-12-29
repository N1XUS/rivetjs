import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Basic",
  summary: "Drag a lane for more minutes. The beds soak in between, so nothing runs off.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".watering-zones__line", "5:00"] },
    { press: ["[data-watering-row='lawn']", "ArrowRight"] },
    { attr: ["[data-watering-row='lawn']", "aria-valuenow", "16"] },
    { press: ["[data-watering-row='lawn']", "ArrowRight"] },
    { attr: ["[data-watering-row='lawn']", "aria-valuenow", "17"] },
    { click: ".watering-zones__go" },
    { expect: [".watering-zones__go", "Stop"] },
  ],
});
