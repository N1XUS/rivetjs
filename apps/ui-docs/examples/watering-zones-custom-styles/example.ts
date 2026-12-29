import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Custom styles",
  summary: "Another water, thicker lanes and other type, by classes and two variables.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 340, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-watering-row='lawn']", "aria-valuenow", "15"] },
    { press: ["[data-watering-row='lawn']", "ArrowRight"] },
    { attr: ["[data-watering-row='lawn']", "aria-valuenow", "16"] },
  ],
});
