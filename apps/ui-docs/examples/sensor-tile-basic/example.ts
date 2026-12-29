import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Usage",
  summary: "One tile alone, with the time the sensor was silent.",
  tags: ["sensor-tile", "chart"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#air", "680 ppm"] },
    { expect: ["#air", "1420 ppm at 7:10"] },
    { press: ["#air input", "Home"] },
    { expect: ["#air", "620 ppm"] },
    { press: ["#air input", "Escape"] },
    { expect: ["#air", "680 ppm"] },
  ],
});
