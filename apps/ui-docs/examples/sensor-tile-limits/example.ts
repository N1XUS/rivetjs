import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Limits",
  summary: "Well, past a first limit, past a second one, and silent. The words come from the limit.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#cellar", "data-level", "warning"] },
    { attr: ["#nursery", "data-level", "danger"] },
    { expect: ["#attic", "No data"] },
    { press: ["#nursery input", "ArrowLeft"] },
    { expect: ["#nursery", "PM, much too dry"] },
  ],
});
