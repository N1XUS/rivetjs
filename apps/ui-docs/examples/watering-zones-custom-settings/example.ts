import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Custom settings",
  summary: "A switch of the app among the settings of a zone.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-watering-row='lawn']" },
    { expect: [".watering-zones__settings", "Only when dry"] },
    { attr: ["#dry-lawn input", "checked", null] },
    { press: ["#dry-lawn", "Space"] },
    { expect: ["#dry", "Only when dry: Lawn"] },
  ],
});
