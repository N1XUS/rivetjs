import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Rain comes",
  summary: "The water leaves the lanes, the plan stays as an outline. It can still be watered.",
  tags: ["watering-zones", "device"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#garden", "data-skipped", null] },
    { click: "#rain" },
    { attr: ["#garden", "data-skipped", "true"] },
    { expect: [".watering-zones__line", "8 mm of rain by noon"] },
    { click: ".watering-zones__go" },
    { attr: ["#garden", "data-skipped", null] },
  ],
});
