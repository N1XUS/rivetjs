import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Custom action",
  summary: "An icon on the button of the alarm. It waits with the button.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#sink button" }, { expect: ["#sink", "Asked, no answer yet"] }, { expect: ["#sink", "Valve closed"] }],
});
