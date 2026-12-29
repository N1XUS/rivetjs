import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: On and off",
  summary: "A mark for every half hour, as tall as the time the door stood open. New reports arrive without a jump.",
  tags: ["sensor-tile", "live"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#garage", "Opened 1:00"] },
    { click: "#report" },
    { expect: ["#garage", "Opened 3:15"] },
    { expect: ["#garage", "Open"] },
    { click: "#report" },
    { expect: ["#garage", "Closed"] },
  ],
});
