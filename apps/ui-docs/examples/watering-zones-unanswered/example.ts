import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: No answer",
  summary: "onStart returns a promise. While it is open the button is pale, and when it fails the line says so.",
  tags: ["watering-zones", "error"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".watering-zones__go" },
    { expect: [".watering-zones__line", "The controller did not answer"] },
    { attr: [".watering-zones__go", "data-state", "unanswered"] },
  ],
});
