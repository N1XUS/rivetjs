import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Custom value",
  summary: "A small unit beside our number, and an icon in the corner that tells the level.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#air [data-sensor-value]", "680ppm"] },
    { press: ["#air input", "Home"] },
    { expect: ["#air [data-sensor-value]", "1420ppm"] },
    { attr: ["#air [data-slot='sensor-tile-extra'] svg", "data-stuffy", ""] },
  ],
});
