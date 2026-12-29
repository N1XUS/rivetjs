import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Group",
  summary: "Drag over one tile and all of them go back to that moment. Water under the sink brings its tile forward, with the one thing to do.",
  tags: ["sensor-tile", "drag", "alarm"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { expect: ["#bedroom", "18.0° at 6:10"] },
    { press: ["#bedroom input", "Home"] },
    { expect: ["#moment", "3:10"] },
    { press: ["#bedroom input", "Escape"] },
    { expect: ["#moment", "Now"] },
    { click: "#spill" },
    { expect: ["#sink", "Water"] },
    { click: "#sink button" },
    { expect: ["#sink", "Valve closed"] },
    { expect: ["#sink", "Valve is closed"] },
  ],
});
